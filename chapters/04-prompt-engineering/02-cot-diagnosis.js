// Chapter 4 — Prompt Engineering for Grok
// Listing: Chain-of-thought + structured output for bug diagnosis
// Run: node chapters/04-prompt-engineering/02-cot-diagnosis.js

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const DiagnosisResult = z.object({
  step_1_error_analysis: z.string().describe("What the error message tells us"),
  step_2_code_analysis: z.string().describe("What the relevant code does"),
  step_3_execution_trace: z.string().describe("How execution reaches the error"),
  root_cause: z.string().describe("The underlying cause of the bug"),
  fix: z.string().describe("The specific code change to fix it"),
  confidence: z.number().describe("Confidence in the diagnosis, 0.0 to 1.0"),
});

async function diagnose(error, code) {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content:
          "You are a senior JavaScript developer debugging a production issue. " +
          "Analyze the error and code systematically. Fill in each step of your " +
          "reasoning. Be specific — reference actual variable names and line numbers.",
      },
      {
        role: "user",
        content: `Error:\n${error}\n\nCode:\n${code}`,
      },
    ],
    response_format: zodResponseFormat(DiagnosisResult, "diagnosis"),
    temperature: 0,
  });

  return DiagnosisResult.parse(JSON.parse(response.choices[0].message.content));
}

async function main() {
  const error = `TypeError: Cannot read properties of undefined (reading 'map')
    at processUsers (/app/src/users.js:15:28)
    at async handleRequest (/app/src/server.js:42:18)`;

  const code = `async function processUsers(filters) {
  const response = await fetch('/api/users?' + new URLSearchParams(filters));
  const data = await response.json();

  // Line 15 — the error occurs here
  const names = data.users.map(user => user.name);

  return {
    count: names.length,
    names: names,
  };
}`;

  const result = await diagnose(error, code);

  console.log("=== Bug Diagnosis ===\n");
  console.log(`1. Error Analysis:\n   ${result.step_1_error_analysis}\n`);
  console.log(`2. Code Analysis:\n   ${result.step_2_code_analysis}\n`);
  console.log(`3. Execution Trace:\n   ${result.step_3_execution_trace}\n`);
  console.log(`Root Cause: ${result.root_cause}\n`);
  console.log(`Fix: ${result.fix}\n`);
  console.log(`Confidence: ${(result.confidence * 100).toFixed(0)}%`);
}

main();
