// Chapter 13 — Agent Communication and Coordination
// Listing: JudgeAgent resolves a market vs. competitor analyst conflict
// Run: node chapters/13-agent-coordination/03-judge-demo.js

import { JudgeAgent } from "./judge-agent.js";

const judge = new JudgeAgent();

const resolution = await judge.resolve([
  {
    agent: "market-analyst",
    content:
      "The EV battery market is experiencing explosive growth. Demand is projected to triple by 2030, driven by government mandates and declining costs.",
  },
  {
    agent: "competitor-analyst",
    content:
      "The EV battery market is becoming saturated. The top 5 manufacturers now control 85% of production, and margins are compressing rapidly.",
  },
]);

console.log(JSON.stringify(resolution, null, 2));
console.log("\nSynthesized conclusion:");
console.log(resolution.synthesized_conclusion);
