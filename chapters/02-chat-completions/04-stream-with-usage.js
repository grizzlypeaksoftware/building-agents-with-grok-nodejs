// Chapter 2 — Chat Completions and the Basics
// Listing: streamWithUsage — collect chunks and capture token usage from final chunk
// Run: node chapters/02-chat-completions/04-stream-with-usage.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function streamWithUsage(messages) {
  const stream = await client.chat.completions.create({
    model: "grok-4-fast",
    messages,
    stream: true,
    stream_options: { include_usage: true },
  });

  const chunks = [];
  let usage = null;

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    if (content) {
      process.stdout.write(content);
      chunks.push(content);
    }

    // Usage comes in the final chunk
    if (chunk.usage) {
      usage = chunk.usage;
    }
  }

  console.log();

  return {
    content: chunks.join(""),
    usage,
  };
}

const result = await streamWithUsage([
  { role: "user", content: "List three uses for a Raspberry Pi in one sentence each." },
]);

console.log("\nUsage:", result.usage);
