// Chapter 1 — Why Grok?
// Listing: Understanding the Response — print the full response object
// Run: node chapters/01-why-grok/02-inspect-response.js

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

  console.log(JSON.stringify(response, null, 2));
}

main();
