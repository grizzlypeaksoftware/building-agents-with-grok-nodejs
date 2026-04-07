// Chapter 1 — Why Grok?
// Listing: A More Complete Example — The Question Answerer
// Run: node chapters/01-why-grok/04-question-answerer.js "What causes the northern lights?"

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function answerQuestion(question) {
  const startTime = Date.now();

  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant. Give clear, concise answers. " +
          "If the question is ambiguous, address the most likely interpretation.",
      },
      {
        role: "user",
        content: question,
      },
    ],
  });

  const elapsed = Date.now() - startTime;
  const message = response.choices[0].message;
  const usage = response.usage;

  return {
    answer: message.content,
    finishReason: response.choices[0].finish_reason,
    promptTokens: usage.prompt_tokens,
    completionTokens: usage.completion_tokens,
    totalTokens: usage.total_tokens,
    latencyMs: elapsed,
  };
}

async function main() {
  const question = process.argv.slice(2).join(" ");

  if (!question) {
    console.log("Usage: node 04-question-answerer.js <your question>");
    console.log('Example: node 04-question-answerer.js "What causes northern lights?"');
    process.exit(1);
  }

  console.log(`\nAsking Grok: "${question}"\n`);

  try {
    const result = await answerQuestion(question);

    console.log(result.answer);
    console.log(`\n--- Stats ---`);
    console.log(`Finish reason: ${result.finishReason}`);
    console.log(`Tokens: ${result.promptTokens} in / ${result.completionTokens} out / ${result.totalTokens} total`);
    console.log(`Latency: ${result.latencyMs}ms`);
  } catch (error) {
    if (error.status === 401) {
      console.error("Authentication failed. Check your XAI_API_KEY in .env");
    } else if (error.status === 429) {
      console.error("Rate limited. Wait a moment and try again.");
    } else {
      console.error(`API error: ${error.message}`);
    }
    process.exit(1);
  }
}

main();
