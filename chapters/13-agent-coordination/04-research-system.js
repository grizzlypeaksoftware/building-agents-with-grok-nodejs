// Chapter 13 — Agent Communication and Coordination
// Listing: full multi-agent ResearchSystem in action
// Run: node chapters/13-agent-coordination/04-research-system.js

import { ResearchSystem } from "./research-system.js";

const system = new ResearchSystem();
const result = await system.run(
  "The impact of large language models on software engineering practices in 2025-2026"
);

console.log("\n" + "=".repeat(60));
console.log("FINAL REPORT");
console.log("=".repeat(60));
console.log(result.report);
console.log("\n--- Statistics ---");
console.log(`Revisions: ${result.revisions}`);
console.log(`Total tokens: ${result.totalTokens.total_tokens}`);
console.log(`Time: ${(result.elapsed / 1000).toFixed(1)}s`);
console.log(`Review score: ${result.review.overall_score}/10`);
