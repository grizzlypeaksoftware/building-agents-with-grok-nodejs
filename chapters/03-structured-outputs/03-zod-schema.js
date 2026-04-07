// Chapter 3 — Structured Outputs and JSON Mode
// Listing: Using Zod for type-safe schemas
// Run: node chapters/03-structured-outputs/03-zod-schema.js

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

// Define schema with Zod — much cleaner than raw JSON schema
const PersonInfo = z.object({
  name: z.string(),
  age: z.number(),
  company: z.string(),
  job_title: z.string(),
  skills: z.array(z.string()),
  is_manager: z.boolean(),
});

async function extractPerson(text) {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content:
          "Extract person information from the text. Infer skills from context " +
          "if not explicitly stated. Set is_manager to true if the title implies management.",
      },
      { role: "user", content: text },
    ],
    response_format: zodResponseFormat(PersonInfo, "person_info"),
  });

  const raw = JSON.parse(response.choices[0].message.content);

  // Zod can also validate the response (belt and suspenders)
  return PersonInfo.parse(raw);
}

async function main() {
  const person = await extractPerson(
    "Sarah Chen leads the machine learning team at Netflix. " +
    "She's 42 and has published papers on recommendation systems and NLP."
  );

  console.log(person);
}

main();
