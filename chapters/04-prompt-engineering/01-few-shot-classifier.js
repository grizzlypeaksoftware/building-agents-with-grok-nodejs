// Chapter 4 — Prompt Engineering for Grok
// Listing: Few-shot prompting in the messages array — intent classifier
// Run: node chapters/04-prompt-engineering/01-few-shot-classifier.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function classifyIntent(text) {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          "Classify the user's intent. Respond with only the intent label, nothing else.",
      },
      // Few-shot examples
      { role: "user", content: "How do I reset my password?" },
      { role: "assistant", content: "ACCOUNT_MANAGEMENT" },
      { role: "user", content: "The app crashes when I try to upload a file larger than 10MB" },
      { role: "assistant", content: "BUG_REPORT" },
      { role: "user", content: "Can you add dark mode to the dashboard?" },
      { role: "assistant", content: "FEATURE_REQUEST" },
      { role: "user", content: "I was charged twice for my subscription this month" },
      { role: "assistant", content: "BILLING_ISSUE" },
      // Actual input
      { role: "user", content: text },
    ],
  });

  return response.choices[0].message.content.trim();
}

async function main() {
  const testCases = [
    "My account shows the wrong email address",
    "The search feature returns no results even though I know the data exists",
    "Would it be possible to export reports as PDF?",
    "I need a refund for last month's payment",
    "The page loads very slowly on mobile devices",
  ];

  for (const text of testCases) {
    const intent = await classifyIntent(text);
    console.log(`"${text}"`);
    console.log(`  → ${intent}\n`);
  }
}

main();
