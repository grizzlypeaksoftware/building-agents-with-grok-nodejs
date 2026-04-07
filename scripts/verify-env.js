// scripts/verify-env.js
// Quick preflight: verifies Node version, .env presence, and a working Grok API call.

import "dotenv/config";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

function checkNode() {
  const major = parseInt(process.versions.node.split(".")[0], 10);
  if (major < 20) {
    console.error(`FAIL  Node ${process.versions.node} detected — Node 20+ is required.`);
    process.exit(1);
  }
  console.log(`PASS  Node ${process.versions.node}`);
}

function checkEnv() {
  if (!process.env.XAI_API_KEY) {
    console.error("FAIL  XAI_API_KEY is not set. Copy .env.example to .env and add your key.");
    process.exit(1);
  }
  console.log("PASS  XAI_API_KEY is set");
}

async function checkApi() {
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI({
    apiKey: process.env.XAI_API_KEY,
    baseURL: "https://api.x.ai/v1",
  });

  try {
    const response = await client.chat.completions.create({
      model: "grok-4-fast",
      messages: [{ role: "user", content: "Reply with the single word: OK" }],
    });
    const text = response.choices[0].message.content.trim();
    console.log(`PASS  API reachable — model replied: "${text}"`);
  } catch (error) {
    console.error(`FAIL  API call failed: ${error.message}`);
    process.exit(1);
  }
}

console.log("Verifying environment...\n");
checkNode();
checkEnv();
await checkApi();
console.log("\nAll checks passed. You're ready to go.");
