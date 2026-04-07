// Chapter 2 — Chat Completions and the Basics
// Listing: Streaming Responses — basic streaming
// Run: node chapters/02-chat-completions/03-streaming.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function main() {
  const stream = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content: "You are a technical writer. Explain concepts clearly with examples.",
      },
      {
        role: "user",
        content: "Explain how database indexes work and when they can hurt performance.",
      },
    ],
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    process.stdout.write(content);
  }

  console.log(); // Final newline
}

main();
