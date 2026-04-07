// Chapter 8 — Planning Agents
// Listing: Dynamic replanning — force a battery search failure and watch the
// planner work around it.
// Run: node chapters/08-planning-agents/02-replan-on-failure.js

import { PlanningAgent } from "./planning-agent.js";
import { writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const WORKSPACE = resolve("./agent-workspace");

const tools = [
  {
    type: "function",
    function: {
      name: "web_search",
      description: "Search the web for information.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_file",
      description: "Save content to a file in the workspace.",
      parameters: {
        type: "object",
        properties: {
          filename: { type: "string", description: "Filename" },
          content: { type: "string", description: "Content" },
        },
        required: ["filename", "content"],
      },
    },
  },
];

const baseHandlers = {
  async web_search(input) {
    const query = typeof input === "string" ? input : input.query || input;
    const topics = {
      solar: "Solar capacity grew 30% in 2025.",
      wind: "Offshore wind doubled in 2025.",
      battery: "Solid-state batteries entered pilot production.",
    };
    const match = Object.entries(topics).find(([k]) => query.toLowerCase().includes(k));
    return match ? { query, results: match[1] } : { query, results: "No data." };
  },

  async save_file(input) {
    const filename = typeof input === "object" ? input.filename || "report.md" : "report.md";
    const content = typeof input === "object" ? input.content || String(input) : input;
    const dir = resolve(WORKSPACE, "reports");
    await mkdir(dir, { recursive: true });
    const filepath = resolve(dir, filename);
    await writeFile(filepath, content, "utf-8");
    return { saved: true, path: filepath };
  },
};

// Force battery searches to fail
const failingHandlers = {
  ...baseHandlers,
  async web_search(input) {
    const query = typeof input === "string" ? input : input.query || input;
    if (query.toLowerCase().includes("battery")) {
      throw new Error("Search service unavailable");
    }
    return baseHandlers.web_search(input);
  },
};

const agent = new PlanningAgent({
  tools,
  toolHandlers: failingHandlers,
  model: "grok-4",
  maxReplans: 2,
  verbose: true,
});

const result = await agent.run(
  "Research renewable energy trends including solar, wind, and battery storage. Write a summary report."
);

console.log("\n=== Result ===");
console.log("Success:", result.success);
console.log("Replans:", result.replans);
