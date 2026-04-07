// Chapter 2 — Chat Completions and the Basics
// Listing: A complete multi-turn conversation
// Run: node chapters/02-chat-completions/01-multi-turn.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function main() {
  const messages = [
    {
      role: "system",
      content:
        "You are a database expert. Give concise, practical advice. " +
        "When recommending a technology, explain one key advantage and one key risk.",
    },
    {
      role: "user",
      content: "Should I use MongoDB or PostgreSQL for a new e-commerce platform?",
    },
  ];

  // First turn
  const response1 = await client.chat.completions.create({
    model: "grok-4-fast",
    messages,
  });

  const answer1 = response1.choices[0].message.content;
  console.log("Grok:", answer1);

  // Add the assistant's response to the conversation
  messages.push({ role: "assistant", content: answer1 });

  // Second turn — follow-up question
  messages.push({
    role: "user",
    content: "What about if we need to support 50 million products with complex filtering?",
  });

  const response2 = await client.chat.completions.create({
    model: "grok-4-fast",
    messages,
  });

  const answer2 = response2.choices[0].message.content;
  console.log("\nGrok:", answer2);

  console.log(`\nTotal messages in conversation: ${messages.length + 1}`);
  console.log(
    `Total tokens used: ${response1.usage.total_tokens + response2.usage.total_tokens}`
  );
}

main();
