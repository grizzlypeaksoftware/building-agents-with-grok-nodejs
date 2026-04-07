// Appendix A — xAI API Reference
// Function calling — defining a tool and processing the model's tool_calls
// Run: node appendices/a-api-reference/03-tool-call.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const tools = [
  {
    type: "function",
    function: {
      name: "get_weather",
      description: "Get current weather for a location",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string", description: "City name or coordinates" },
        },
        required: ["location"],
      },
    },
  },
];

const messages = [{ role: "user", content: "What is the weather in Anchorage?" }];

const response = await client.chat.completions.create({
  model: "grok-4-fast",
  messages,
  tools,
});

const message = response.choices[0].message;
console.log("finish_reason:", response.choices[0].finish_reason);
console.log("tool_calls:", message.tool_calls);

// Return a fake tool result and ask for the final answer
messages.push(message);
messages.push({
  role: "tool",
  tool_call_id: message.tool_calls[0].id,
  content: JSON.stringify({ temperature: 42, condition: "cloudy" }),
});

const final = await client.chat.completions.create({
  model: "grok-4-fast",
  messages,
  tools,
});

console.log("\nFinal answer:", final.choices[0].message.content);
