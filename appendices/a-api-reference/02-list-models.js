// Appendix A — xAI API Reference
// List available models via /v1/models
// Run: node appendices/a-api-reference/02-list-models.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const models = await client.models.list();
for (const m of models.data) {
  console.log(`${m.id}  (owned by ${m.owned_by})`);
}
