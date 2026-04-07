// Chapter 5 — Function Calling
// Listing: The complete tool-use loop — manual implementation (before ToolRunner)
// Run: node chapters/05-function-calling/03-tool-loop.js

import "dotenv/config";
import OpenAI from "openai";
import { calculatorTool, getCurrentTimeTool, getWeatherTool } from "./01-tool-schemas.js";
import { toolHandlers } from "./02-tool-handlers.js";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const tools = [calculatorTool, getCurrentTimeTool, getWeatherTool];

async function processToolCalls(message, messages, handlers) {
  messages.push(message);

  for (const toolCall of message.tool_calls) {
    const functionName = toolCall.function.name;
    const args = JSON.parse(toolCall.function.arguments);

    console.log(`Executing tool: ${functionName}(${JSON.stringify(args)})`);

    const handler = handlers[functionName];
    if (!handler) {
      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify({ error: `Unknown tool: ${functionName}` }),
      });
      continue;
    }

    const result = handler(args);
    messages.push({
      role: "tool",
      tool_call_id: toolCall.id,
      content: JSON.stringify(result),
    });
  }

  return messages;
}

async function runToolLoop(messages, tools, handlers, maxIterations = 10) {
  let iterations = 0;

  while (iterations < maxIterations) {
    iterations++;

    const response = await client.chat.completions.create({
      model: "grok-4",
      messages,
      tools,
    });

    const message = response.choices[0].message;
    const finishReason = response.choices[0].finish_reason;

    if (finishReason !== "tool_calls" || !message.tool_calls) {
      messages.push(message);
      return { messages, response: message.content, iterations };
    }

    await processToolCalls(message, messages, handlers);
    console.log(`Iteration ${iterations}: processed ${message.tool_calls.length} tool call(s)`);
  }

  return {
    messages,
    response: "Max iterations reached without a final response.",
    iterations,
  };
}

const messages = [
  {
    role: "system",
    content:
      "You are a helpful assistant with access to tools. Use them to answer questions accurately.",
  },
  { role: "user", content: "What is 47 * 89 + 12?" },
];

const result = await runToolLoop(messages, tools, toolHandlers);
console.log("\nFinal answer:", result.response);
console.log("Iterations:", result.iterations);
