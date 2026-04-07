// shared/tool-runner.js
// The ToolRunner class introduced in Chapter 5. Reused throughout Part II onward.

import "dotenv/config";
import OpenAI from "openai";

export class ToolRunner {
  constructor({
    apiKey = process.env.XAI_API_KEY,
    model = "grok-4",
    tools = [],
    toolHandlers = {},
    maxIterations = 10,
    systemPrompt = "You are a helpful assistant. Use your tools to answer questions accurately.",
    parallel = true,
  } = {}) {
    this.client = new OpenAI({
      apiKey,
      baseURL: "https://api.x.ai/v1",
    });
    this.model = model;
    this.tools = tools;
    this.toolHandlers = toolHandlers;
    this.maxIterations = maxIterations;
    this.systemPrompt = systemPrompt;
    this.parallel = parallel;
  }

  async executeToolCalls(message, messages) {
    messages.push(message);

    const execute = async (toolCall) => {
      const name = toolCall.function.name;
      let args;

      try {
        args = JSON.parse(toolCall.function.arguments);
      } catch (err) {
        return {
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify({ error: `Invalid JSON arguments: ${err.message}` }),
        };
      }

      const handler = this.toolHandlers[name];
      if (!handler) {
        return {
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify({
            error: `Unknown tool: ${name}. Available tools: ${Object.keys(this.toolHandlers).join(", ")}`,
          }),
        };
      }

      try {
        const result = await Promise.resolve(handler(args));
        return {
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        };
      } catch (err) {
        return {
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify({ error: `Tool execution failed: ${err.message}` }),
        };
      }
    };

    let results;
    if (this.parallel) {
      results = await Promise.all(message.tool_calls.map(execute));
    } else {
      results = [];
      for (const toolCall of message.tool_calls) {
        results.push(await execute(toolCall));
      }
    }

    messages.push(...results);
    return messages;
  }

  async run(userMessage, conversationHistory = []) {
    const messages = [
      { role: "system", content: this.systemPrompt },
      ...conversationHistory,
      { role: "user", content: userMessage },
    ];

    let iterations = 0;
    let totalToolCalls = 0;

    while (iterations < this.maxIterations) {
      iterations++;

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: this.tools.length > 0 ? this.tools : undefined,
      });

      const message = response.choices[0].message;
      const finishReason = response.choices[0].finish_reason;

      if (finishReason !== "tool_calls" || !message.tool_calls) {
        messages.push(message);
        return {
          response: message.content,
          messages,
          iterations,
          totalToolCalls,
        };
      }

      totalToolCalls += message.tool_calls.length;
      await this.executeToolCalls(message, messages);
    }

    return {
      response: "Maximum iterations reached. The agent could not complete the task.",
      messages,
      iterations,
      totalToolCalls,
    };
  }
}
