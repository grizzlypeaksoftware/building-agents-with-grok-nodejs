// Chapter 2 — Chat Completions and the Basics
// Listing: Error Handling — exponential backoff with jitter
// Run: node chapters/02-chat-completions/05-retry-with-backoff.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function callWithRetry(fn, maxRetries = 3) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      // Don't retry auth errors
      if (error.status === 401 || error.status === 403) {
        throw error;
      }

      // Don't retry if we've exhausted retries
      if (attempt === maxRetries) {
        throw error;
      }

      // Calculate delay: 1s, 2s, 4s with random jitter
      const baseDelay = Math.pow(2, attempt) * 1000;
      const jitter = Math.random() * 1000;
      const delay = baseDelay + jitter;

      console.warn(
        `Request failed (attempt ${attempt + 1}/${maxRetries + 1}): ${error.message}. ` +
        `Retrying in ${Math.round(delay)}ms...`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

const response = await callWithRetry(() =>
  client.chat.completions.create({
    model: "grok-4-fast",
    messages: [{ role: "user", content: "Say hello." }],
  })
);

console.log(response.choices[0].message.content);
