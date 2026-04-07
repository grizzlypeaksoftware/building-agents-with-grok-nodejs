// Chapter 6 — Building Real Tools
// Listing: Grok's built-in web search — handled server-side by xAI
// Run: node chapters/06-real-tools/01-web-search.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const response = await client.chat.completions.create({
  model: "grok-4",
  messages: [
    { role: "user", content: "What are the latest developments in quantum computing this week?" },
  ],
  tools: [
    {
      type: "web_search",
      web_search: {},
    },
  ],
});

console.log(response.choices[0].message.content);
