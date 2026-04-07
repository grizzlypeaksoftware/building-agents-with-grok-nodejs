// Chapter 2 — Chat Completions and the Basics
// Listing: Temperature and Top-P — agent task at temperature 0
// Run: node chapters/02-chat-completions/02-temperature.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

// Agent task — low temperature for consistency
const response = await client.chat.completions.create({
  model: "grok-4-fast",
  temperature: 0,
  messages: [
    {
      role: "system",
      content: "Classify the following support ticket as: BUG, FEATURE_REQUEST, QUESTION, or COMPLAINT.",
    },
    {
      role: "user",
      content: "The export button doesn't work when I have more than 1000 rows selected.",
    },
  ],
});

console.log(response.choices[0].message.content);
