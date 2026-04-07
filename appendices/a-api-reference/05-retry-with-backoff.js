// Appendix A — xAI API Reference
// Generic withRetry helper — exponential backoff with jitter on 429/500/503
// Run: node appendices/a-api-reference/05-retry-with-backoff.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export async function withRetry(fn, { maxRetries = 3, baseDelay = 1000 } = {}) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) throw error;

      const isRetryable = [429, 500, 503].includes(error.status);
      if (!isRetryable) throw error;

      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      console.warn(`Retry ${attempt + 1}/${maxRetries} after ${Math.round(delay)}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

const response = await withRetry(() =>
  client.chat.completions.create({
    model: "grok-4-fast",
    messages: [{ role: "user", content: "Hello" }],
  })
);

console.log(response.choices[0].message.content);
