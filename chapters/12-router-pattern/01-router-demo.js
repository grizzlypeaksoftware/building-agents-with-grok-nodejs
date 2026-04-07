// Chapter 12 — The Router Pattern
// Listing: end-to-end demo — register three specialists and route a batch of requests
// Run: node chapters/12-router-pattern/01-router-demo.js

import { Router } from "./router.js";
import { researchAgent, writingAgent, codingAgent } from "./specialists.js";

const router = new Router({
  specialists: [researchAgent, writingAgent, codingAgent],
});

console.log("Registered specialists:");
for (const s of router.getSpecialists()) {
  console.log(`  - ${s.name}: ${s.description} (${s.toolCount} tools)`);
}

const requests = [
  "What are the latest developments in quantum computing?",
  "Write me a professional email declining a meeting invitation",
  "Create a Node.js function that converts CSV data to JSON",
  "Edit this text to be more concise: 'In my personal opinion, I think that the project has the potential to possibly succeed if we are able to adequately address the various and numerous challenges that we are currently facing at this point in time.'",
];

for (const request of requests) {
  console.log("\n" + "=".repeat(70));
  console.log(`USER: ${request}`);
  console.log("=".repeat(70));

  const { result } = await router.handle(request);

  console.log(`\n[Response from ${result.agent}]`);
  console.log(result.response);
  console.log(`\n  (${result.iterations} iteration(s))`);
}
