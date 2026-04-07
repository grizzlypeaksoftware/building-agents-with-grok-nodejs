// Chapter 13 — Agent Communication and Coordination
// Listing: ParallelExecutor.executeAndMerge — three analysts in parallel + merge
// Run: node chapters/13-agent-coordination/02-parallel-merge.js

import { ParallelExecutor } from "./parallel-executor.js";

const executor = new ParallelExecutor({ concurrencyLimit: 3 });

const researchTasks = [
  {
    name: "market-analysis",
    systemPrompt: "You are a market research analyst. Analyze the given market.",
    input: "Analyze the current state of the electric vehicle battery market.",
  },
  {
    name: "competitor-analysis",
    systemPrompt:
      "You are a competitive analyst. Analyze key players in the given space.",
    input: "Identify and analyze the top 5 EV battery manufacturers worldwide.",
  },
  {
    name: "technology-trends",
    systemPrompt: "You are a technology analyst. Identify emerging trends.",
    input: "What are the most promising emerging technologies in EV batteries?",
  },
];

const mergePrompt = `You are a senior analyst. You will receive research from three different analysts covering market analysis, competitor analysis, and technology trends. Synthesize their findings into a single coherent executive brief. Resolve any contradictions. Highlight the most important insights.`;

const result = await executor.executeAndMerge(researchTasks, mergePrompt);
console.log("\n=== Merged Brief ===\n");
console.log(result.merged);
