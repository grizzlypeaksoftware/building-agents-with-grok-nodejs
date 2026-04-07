// Chapter 3 — Structured Outputs and JSON Mode
// Listing: Complex schema with nested objects, arrays, and enums (job listing)
// Run: node chapters/03-structured-outputs/02-complex-schema.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const jobListingSchema = {
  type: "json_schema",
  json_schema: {
    name: "job_listing",
    strict: true,
    schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        company: { type: "string" },
        location: {
          type: "object",
          properties: {
            city: { type: "string" },
            state: { type: "string" },
            remote: { type: "boolean" },
          },
          required: ["city", "state", "remote"],
          additionalProperties: false,
        },
        salary: {
          type: "object",
          properties: {
            min: { type: "number" },
            max: { type: "number" },
            currency: { type: "string" },
          },
          required: ["min", "max", "currency"],
          additionalProperties: false,
        },
        requirements: {
          type: "array",
          items: { type: "string" },
        },
        experience_level: {
          type: "string",
          enum: ["junior", "mid", "senior", "lead", "principal"],
        },
      },
      required: [
        "title",
        "company",
        "location",
        "salary",
        "requirements",
        "experience_level",
      ],
      additionalProperties: false,
    },
  },
};

async function extractJobListing(text) {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content:
          "Extract structured job listing data from the provided text. " +
          "If a salary is not mentioned, estimate based on the role and location. " +
          "If location is not specified, use 'Unknown' for city and state and set remote to false.",
      },
      {
        role: "user",
        content: text,
      },
    ],
    response_format: jobListingSchema,
  });

  return JSON.parse(response.choices[0].message.content);
}

async function main() {
  const listing = await extractJobListing(`
    We're hiring a Senior Backend Engineer at Stripe! Based in San Francisco, CA
    with remote options available. Salary range: $180,000 - $250,000 USD.

    Requirements:
    - 5+ years of experience with distributed systems
    - Strong knowledge of Ruby, Java, or Go
    - Experience with payment processing systems
    - BS in Computer Science or equivalent
  `);

  console.log(JSON.stringify(listing, null, 2));
}

main();
