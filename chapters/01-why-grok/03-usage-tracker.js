// Chapter 1 — Why Grok?
// Listing: Token Counting and Cost Awareness — a simple usage tracker
// Run: node chapters/01-why-grok/03-usage-tracker.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

// Simple token usage tracker
const usageTracker = {
  totalPromptTokens: 0,
  totalCompletionTokens: 0,
  totalRequests: 0,

  record(usage) {
    this.totalPromptTokens += usage.prompt_tokens;
    this.totalCompletionTokens += usage.completion_tokens;
    this.totalRequests += 1;
  },

  report() {
    const totalTokens = this.totalPromptTokens + this.totalCompletionTokens;
    console.log("\n--- Token Usage Report ---");
    console.log(`Requests made: ${this.totalRequests}`);
    console.log(`Prompt tokens: ${this.totalPromptTokens.toLocaleString()}`);
    console.log(`Completion tokens: ${this.totalCompletionTokens.toLocaleString()}`);
    console.log(`Total tokens: ${totalTokens.toLocaleString()}`);
    console.log("----------------------------\n");
  },
};

async function ask(question) {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [{ role: "user", content: question }],
  });

  usageTracker.record(response.usage);

  return response.choices[0].message.content;
}

async function main() {
  const questions = [
    "What is the capital of France?",
    "Explain the difference between TCP and UDP in two sentences.",
    "Write a haiku about JavaScript.",
  ];

  for (const question of questions) {
    console.log(`Q: ${question}`);
    const answer = await ask(question);
    console.log(`A: ${answer}\n`);
  }

  usageTracker.report();
}

main();
