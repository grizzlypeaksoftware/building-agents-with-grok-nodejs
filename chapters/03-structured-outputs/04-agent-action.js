// Chapter 3 — Structured Outputs and JSON Mode
// Listing: Complex Zod schemas for agent decision-making
// Run: node chapters/03-structured-outputs/04-agent-action.js

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const AgentAction = z.object({
  reasoning: z.string().describe("Step-by-step reasoning for the decision"),
  action: z.enum(["search", "calculate", "respond", "clarify"]),
  action_input: z.string().describe("The input to pass to the chosen action"),
  confidence: z.number().describe("Confidence score from 0.0 to 1.0"),
});

async function decideAction(userQuery, context = "") {
  const systemPrompt = `You are an AI assistant that decides how to handle user queries.

Available actions:
- search: Look up information (use when the query needs current or factual data)
- calculate: Perform a calculation (use when the query involves math)
- respond: Answer directly from your knowledge (use when you're confident in the answer)
- clarify: Ask the user for more information (use when the query is ambiguous)

Think through your reasoning step by step, then choose the best action.`;

  const userMessage = context
    ? `Context: ${context}\n\nUser query: ${userQuery}`
    : userQuery;

  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    response_format: zodResponseFormat(AgentAction, "agent_action"),
    temperature: 0,
  });

  return AgentAction.parse(JSON.parse(response.choices[0].message.content));
}

async function main() {
  const queries = [
    "What's the weather in Tokyo right now?",
    "What's 15% of $234.50?",
    "What does the term 'idempotent' mean in programming?",
    "Help me with my project",
  ];

  for (const query of queries) {
    console.log(`\nQuery: "${query}"`);
    const decision = await decideAction(query);
    console.log(`  Action: ${decision.action}`);
    console.log(`  Input: ${decision.action_input}`);
    console.log(`  Confidence: ${decision.confidence}`);
    console.log(`  Reasoning: ${decision.reasoning.substring(0, 120)}...`);
  }
}

main();
