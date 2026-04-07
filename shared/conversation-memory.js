// shared/conversation-memory.js
// ConversationMemory class introduced in Chapter 9.
// Three strategies: "sliding", "summarization", "hybrid".

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

export function estimateMessageTokens(messages) {
  let total = 0;
  for (const msg of messages) {
    total += 4;
    if (typeof msg.content === "string") {
      total += estimateTokens(msg.content);
    }
    if (msg.tool_calls) {
      for (const call of msg.tool_calls) {
        total += estimateTokens(call.function.name);
        total += estimateTokens(call.function.arguments);
        total += 10;
      }
    }
  }
  total += 2;
  return total;
}

export class ConversationMemory {
  constructor({
    systemPrompt,
    strategy = "hybrid",
    maxTokens = 50000,
    maxMessages = 50,
    summarizeThreshold = 0.7,
    recentWindowSize = 20,
    model = "grok-4-fast",
  }) {
    this.systemMessage = { role: "system", content: systemPrompt };
    this.strategy = strategy;
    this.maxTokens = maxTokens;
    this.maxMessages = maxMessages;
    this.summarizeThreshold = Math.floor(maxTokens * summarizeThreshold);
    this.recentWindowSize = recentWindowSize;
    this.model = model;

    this.messages = [];
    this.summary = null;
    this.totalMessagesProcessed = 0;
    this.summarizationCount = 0;
  }

  addUserMessage(content) {
    this.messages.push({ role: "user", content });
    this.totalMessagesProcessed++;
  }

  addAssistantMessage(content, toolCalls = null) {
    const msg = { role: "assistant", content };
    if (toolCalls) {
      msg.content = null;
      msg.tool_calls = toolCalls;
    }
    this.messages.push(msg);
    this.totalMessagesProcessed++;
  }

  addToolResult(toolCallId, content) {
    this.messages.push({
      role: "tool",
      tool_call_id: toolCallId,
      content: typeof content === "string" ? content : JSON.stringify(content),
    });
    this.totalMessagesProcessed++;
  }

  getMessages() {
    const result = [this.systemMessage];
    if (this.summary) {
      result.push({
        role: "system",
        content: `[Conversation History Summary]\n${this.summary}`,
      });
    }
    result.push(...this.messages);
    return result;
  }

  async manage() {
    switch (this.strategy) {
      case "sliding":
        this._applySlidingWindow();
        break;
      case "summarization":
        await this._applySummarization();
        break;
      case "hybrid":
        await this._applyHybrid();
        break;
    }
  }

  _applySlidingWindow() {
    while (this.messages.length > this.maxMessages) {
      this._removeOldest();
    }

    while (
      this.messages.length > 2 &&
      estimateMessageTokens(this.getMessages()) > this.maxTokens
    ) {
      this._removeOldest();
    }
  }

  async _applySummarization() {
    const tokenCount = estimateMessageTokens(this.getMessages());
    if (tokenCount < this.summarizeThreshold) return;

    const splitPoint = Math.floor(this.messages.length / 2);
    if (splitPoint < 2) return;

    const toSummarize = this.messages.slice(0, splitPoint);
    this.messages = this.messages.slice(splitPoint);

    await this._summarize(toSummarize);
  }

  async _applyHybrid() {
    const tokenCount = estimateMessageTokens(this.getMessages());
    if (tokenCount < this.summarizeThreshold) return;

    if (this.messages.length <= this.recentWindowSize) return;

    const cutoff = this.messages.length - this.recentWindowSize;
    const toSummarize = this.messages.slice(0, cutoff);
    this.messages = this.messages.slice(cutoff);

    while (this.messages.length > 0 && this.messages[0].role === "tool") {
      toSummarize.push(this.messages.shift());
    }

    await this._summarize(toSummarize);
  }

  async _summarize(messages) {
    const conversationText = messages
      .map((msg) => {
        if (msg.role === "tool") {
          return `[Tool Result]: ${msg.content?.substring(0, 200)}`;
        }
        if (msg.tool_calls) {
          const calls = msg.tool_calls.map((tc) => `${tc.function.name}(...)`).join(", ");
          return `Assistant [called: ${calls}]`;
        }
        return `${msg.role}: ${msg.content}`;
      })
      .join("\n");

    const existingSummary = this.summary
      ? `Previous summary:\n${this.summary}\n\nNew messages to incorporate:\n`
      : "";

    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "system",
          content: `Summarize this conversation concisely. Preserve:
- User's name, preferences, and personal details
- Key facts, decisions, and conclusions
- Ongoing tasks and their current status
- Technical context (tools used, code discussed, errors encountered)
Use bullet points. Be thorough but brief.`,
        },
        {
          role: "user",
          content: `${existingSummary}${conversationText}`,
        },
      ],
      temperature: 0.1,
      max_tokens: 800,
    });

    this.summary = response.choices[0].message.content;
    this.summarizationCount++;
  }

  _removeOldest() {
    if (this.messages.length === 0) return;

    const first = this.messages[0];
    if (first.role === "assistant" && first.tool_calls) {
      const toolCallIds = new Set(first.tool_calls.map((tc) => tc.id));
      this.messages.shift();
      while (
        this.messages.length > 0 &&
        this.messages[0].role === "tool" &&
        toolCallIds.has(this.messages[0].tool_call_id)
      ) {
        this.messages.shift();
      }
    } else {
      this.messages.shift();
    }
  }

  getStats() {
    return {
      strategy: this.strategy,
      currentMessages: this.messages.length,
      totalProcessed: this.totalMessagesProcessed,
      hasSummary: this.summary !== null,
      summarizationCount: this.summarizationCount,
      estimatedTokens: estimateMessageTokens(this.getMessages()),
      maxTokens: this.maxTokens,
    };
  }

  serialize() {
    return JSON.stringify({
      strategy: this.strategy,
      systemMessage: this.systemMessage,
      messages: this.messages,
      summary: this.summary,
      totalMessagesProcessed: this.totalMessagesProcessed,
      summarizationCount: this.summarizationCount,
      config: {
        maxTokens: this.maxTokens,
        maxMessages: this.maxMessages,
        summarizeThreshold: this.summarizeThreshold,
        recentWindowSize: this.recentWindowSize,
        model: this.model,
      },
    });
  }

  static deserialize(json) {
    const data = JSON.parse(json);
    const memory = new ConversationMemory({
      systemPrompt: data.systemMessage.content,
      strategy: data.strategy,
      maxTokens: data.config.maxTokens,
      maxMessages: data.config.maxMessages,
      summarizeThreshold: data.config.summarizeThreshold / data.config.maxTokens,
      recentWindowSize: data.config.recentWindowSize,
      model: data.config.model,
    });

    memory.messages = data.messages;
    memory.summary = data.summary;
    memory.totalMessagesProcessed = data.totalMessagesProcessed;
    memory.summarizationCount = data.summarizationCount;

    return memory;
  }
}
