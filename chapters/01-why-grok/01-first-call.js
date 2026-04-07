// Chapter 1 — Why Grok?
// Listing: Your First API Call (the original index.js from the book)
// Run: node chapters/01-why-grok/01-first-call.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function main() {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      { role: "user", content: "What is the capital of France?" },
    ],
  });

  console.log(response.choices[0].message.content);
}

main();
