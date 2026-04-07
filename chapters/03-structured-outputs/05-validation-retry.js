// Chapter 3 — Structured Outputs and JSON Mode
// Listing: Validation and retry strategies — sentiment analysis with feedback loop
// Run: node chapters/03-structured-outputs/05-validation-retry.js

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const SentimentAnalysis = z.object({
  sentiment: z.enum(["positive", "negative", "neutral", "mixed"]),
  confidence: z.number(),
  key_phrases: z.array(z.string()),
  summary: z.string(),
});

// Custom validator — checks semantic correctness beyond schema compliance
function validateSentiment(result) {
  const errors = [];

  if (result.confidence < 0 || result.confidence > 1) {
    errors.push(`Confidence ${result.confidence} is outside [0, 1] range`);
  }

  if (result.key_phrases.length === 0) {
    errors.push("No key phrases extracted");
  }

  if (result.summary.length < 10) {
    errors.push("Summary is too short to be meaningful");
  }

  return errors;
}

async function analyzeSentiment(text, maxRetries = 2) {
  const messages = [
    {
      role: "system",
      content:
        "Analyze the sentiment of the provided text. " +
        "Extract key phrases that drive the sentiment. " +
        "Confidence should be between 0.0 and 1.0. " +
        "Summary should be 1-2 sentences explaining the sentiment.",
    },
    { role: "user", content: text },
  ];

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await client.chat.completions.create({
      model: "grok-4-fast",
      messages,
      response_format: zodResponseFormat(SentimentAnalysis, "sentiment_analysis"),
      temperature: 0,
    });

    const result = SentimentAnalysis.parse(
      JSON.parse(response.choices[0].message.content)
    );

    const validationErrors = validateSentiment(result);

    if (validationErrors.length === 0) {
      return result;
    }

    if (attempt < maxRetries) {
      console.warn(
        `Validation failed (attempt ${attempt + 1}): ${validationErrors.join(", ")}. Retrying...`
      );
      messages.push({ role: "assistant", content: JSON.stringify(result) });
      messages.push({
        role: "user",
        content:
          `The previous response had issues: ${validationErrors.join("; ")}. ` +
          `Please fix these issues and try again.`,
      });
    } else {
      console.warn(`Validation failed after ${maxRetries + 1} attempts. Returning best effort.`);
      return result;
    }
  }
}

async function main() {
  const texts = [
    "This product is absolutely amazing! Best purchase I've ever made. The quality is outstanding and customer service was incredibly helpful.",
    "The food was okay. Nothing special but nothing terrible either. Probably wouldn't go out of my way to come back.",
    "I waited 3 hours for delivery. When it finally arrived, the package was damaged and two items were missing. Completely unacceptable.",
    "The movie started slow and I almost left, but the third act was genuinely brilliant. Not sure how I feel overall.",
  ];

  for (const text of texts) {
    console.log(`\nText: "${text.substring(0, 60)}..."`);
    const result = await analyzeSentiment(text);
    console.log(`  Sentiment: ${result.sentiment} (${(result.confidence * 100).toFixed(0)}%)`);
    console.log(`  Key phrases: ${result.key_phrases.join(", ")}`);
    console.log(`  Summary: ${result.summary}`);
  }
}

main();
