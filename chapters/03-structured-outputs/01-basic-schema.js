// Chapter 3 — Structured Outputs and JSON Mode
// Listing: Basic JSON Schema Response Format
// Run: node chapters/03-structured-outputs/01-basic-schema.js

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
      {
        role: "system",
        content: "Extract the person's information from the text provided.",
      },
      {
        role: "user",
        content: "John Smith is 35 years old and works at Google as a senior engineer.",
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "person_info",
        strict: true,
        schema: {
          type: "object",
          properties: {
            name: { type: "string" },
            age: { type: "number" },
            company: { type: "string" },
            job_title: { type: "string" },
          },
          required: ["name", "age", "company", "job_title"],
          additionalProperties: false,
        },
      },
    },
  });

  const person = JSON.parse(response.choices[0].message.content);
  console.log(person);
}

main();
