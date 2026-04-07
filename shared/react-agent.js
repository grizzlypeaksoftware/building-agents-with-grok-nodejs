// shared/react-agent.js
// Production ReActAgent class introduced in Chapter 7.
// Adds iteration limits, tool-call budgets, timeouts, repetition detection,
// forced finishing, and an onStep observability hook on top of ToolRunner's loop.

import "dotenv/config";
import OpenAI from "openai";

export class ReActAgent {
  constructor({
    apiKey = process.env.XAI_API_KEY,
    model = "grok-4",
    tools = [],
    toolHandlers = {},
    systemPrompt = "",
    maxIterations = 10,
    maxToolCalls = 25,
    timeoutMs = 120000,
    onStep = null,
  } = {}) {
    this.client = new OpenAI({ apiKey, baseURL: "https://api.x.ai/v1" });
    this.model = model;
    this.tools = tools;
    this.toolHandlers = toolHandlers;
    this.systemPrompt = systemPrompt || this.defaultSystemPrompt();
    this.maxIterations = maxIterations;
    this.maxToolCalls = maxToolCalls;
    this.timeoutMs = timeoutMs;
    this.onStep = onStep;
  }

  defaultSystemPrompt() {
    return `You are a reasoning agent that solves problems step by step.

For complex questions:
1. Break the question into sub-questions
2. Answer each sub-question using your tools
3. Combine the sub-answers into a final response

When using tools:
- Use specific, targeted queries
- Verify important facts with multiple sources when possible
- If a tool call fails, try a different approach
- Do not repeat the same tool call with the same parameters

Provide your final answer only when you have sufficient verified information.`;
  }

  async executeToolCall(toolCall) {
    const name = toolCall.function.name;
    let args;

    try {
      args = JSON.parse(toolCall.function.arguments);
    } catch (err) {
      return {
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify({ error: `Malformed arguments: ${err.message}` }),
      };
    }

    const handler = this.toolHandlers[name];
    if (!handler) {
      return {
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify({
          error: `Unknown tool "${name}". Available: ${Object.keys(this.toolHandlers).join(", ")}`,
        }),
      };
    }

    try {
      const result = await Promise.resolve(handler(args));
      const content = JSON.stringify(result);

      if (this.onStep) {
        this.onStep({ type: "tool_result", tool: name, args, result });
      }

      return { role: "tool", tool_call_id: toolCall.id, content };
    } catch (err) {
      return {
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify({ error: `Execution failed: ${err.message}` }),
      };
    }
  }

  detectRepetition(messages) {
    const calls = messages
      .filter((m) => m.role === "assistant" && m.tool_calls)
      .flatMap((m) => m.tool_calls.map((tc) => `${tc.function.name}|${tc.function.arguments}`));

    if (calls.length < 4) return false;
    const last = calls.slice(-2);
    const prev = calls.slice(-4, -2);
    return last[0] === prev[0] && last[1] === prev[1];
  }

  async run(question, conversationHistory = []) {
    const startTime = Date.now();
    const messages = [
      { role: "system", content: this.systemPrompt },
      ...conversationHistory,
      { role: "user", content: question },
    ];

    let iterations = 0;
    let totalToolCalls = 0;
    const trace = [];

    while (iterations < this.maxIterations) {
      if (Date.now() - startTime > this.timeoutMs) {
        return this.buildResult(messages, trace, iterations, totalToolCalls, "timeout");
      }

      iterations++;

      if (this.onStep) {
        this.onStep({ type: "iteration", iteration: iterations });
      }

      if (this.detectRepetition(messages)) {
        messages.push({
          role: "user",
          content:
            "You are repeating previous actions. Provide your best answer with the information collected so far.",
        });
      }

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: this.tools.length > 0 ? this.tools : undefined,
      });

      const message = response.choices[0].message;

      if (!message.tool_calls || message.tool_calls.length === 0) {
        messages.push(message);
        trace.push({ type: "response", content: message.content });
        return this.buildResult(messages, trace, iterations, totalToolCalls, "complete");
      }

      totalToolCalls += message.tool_calls.length;
      trace.push({
        type: "tool_calls",
        calls: message.tool_calls.map((tc) => ({
          name: tc.function.name,
          args: tc.function.arguments,
        })),
      });

      if (totalToolCalls > this.maxToolCalls) {
        return await this.forceFinish(messages, trace, iterations, totalToolCalls);
      }

      messages.push(message);
      const results = await Promise.all(
        message.tool_calls.map((tc) => this.executeToolCall(tc))
      );
      messages.push(...results);
    }

    return this.buildResult(messages, trace, iterations, totalToolCalls, "max_iterations");
  }

  async forceFinish(messages, trace, iterations, totalToolCalls) {
    messages.push({
      role: "user",
      content:
        "Tool call limit reached. Provide your best answer with the information gathered.",
    });

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages,
    });

    messages.push(response.choices[0].message);
    trace.push({ type: "forced_finish", content: response.choices[0].message.content });
    return this.buildResult(messages, trace, iterations + 1, totalToolCalls, "tool_limit");
  }

  buildResult(messages, trace, iterations, totalToolCalls, reason) {
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.content);
    return {
      response: lastAssistant?.content || "No response generated.",
      messages,
      trace,
      iterations,
      totalToolCalls,
      reason,
    };
  }
}
