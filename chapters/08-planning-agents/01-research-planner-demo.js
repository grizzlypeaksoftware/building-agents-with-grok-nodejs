// Chapter 8 — Planning Agents
// Listing: research-planner-demo.js — full planning agent generates and executes
// a research-and-write plan with parallel searches.
// Run: node chapters/08-planning-agents/01-research-planner-demo.js

import { PlanningAgent } from "./planning-agent.js";
import { writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const WORKSPACE = resolve("./agent-workspace");

const tools = [
  {
    type: "function",
    function: {
      name: "web_search",
      description: "Search the web for information. Returns relevant results with sources.",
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
      description: "Save text content to a file in the workspace directory.",
      parameters: {
        type: "object",
        properties: {
          filename: { type: "string", description: "Filename to save as" },
          content: { type: "string", description: "Text content to save" },
        },
        required: ["filename", "content"],
      },
    },
  },
];

const toolHandlers = {
  async web_search(input) {
    const query = typeof input === "string" ? input : input.query || input;
    console.log(`    [web_search] "${query}"`);

    const topics = {
      solar:
        "Solar energy capacity grew 30% in 2025, with global installations exceeding 400 GW. Perovskite solar cells reached 33% efficiency in lab settings. China, the US, and India led installations.",
      wind:
        "Offshore wind capacity doubled in 2025, led by projects in the North Sea and along the US East Coast. Floating wind turbines became commercially viable for the first time.",
      battery:
        "Solid-state batteries entered pilot production in 2025. CATL and Toyota announced commercial-ready cells. Grid-scale storage installations grew 45% year over year.",
      hydrogen:
        "Green hydrogen production costs dropped below $3/kg in optimal locations. The EU and Australia launched major hydrogen export infrastructure projects.",
      policy:
        "The US Inflation Reduction Act continued driving clean energy investment. The EU Carbon Border Adjustment Mechanism took full effect. China set a 2030 target for 1,200 GW of wind and solar.",
    };

    const match = Object.entries(topics).find(([key]) => query.toLowerCase().includes(key));

    if (match) {
      return { query, results: match[1], source: "mock-data" };
    }
    return {
      query,
      results: "General renewable energy trends show strong growth across all sectors in 2025.",
      source: "mock-data",
    };
  },

  async save_file(input) {
    let filename, content;
    if (typeof input === "string") {
      filename = "report.md";
      content = input;
    } else {
      filename = input.filename || "output.md";
      content = input.content || String(input);
    }

    const dir = resolve(WORKSPACE, "reports");
    await mkdir(dir, { recursive: true });
    const filepath = resolve(dir, filename);
    await writeFile(filepath, content, "utf-8");
    console.log(`    [save_file] Saved to ${filepath}`);
    return { saved: true, path: filepath, size: content.length };
  },
};

const agent = new PlanningAgent({
  tools,
  toolHandlers,
  model: "grok-4",
  maxReplans: 2,
  verbose: true,
});

const result = await agent.run(
  "Research current renewable energy trends and write a comprehensive summary report. " +
    "Cover solar, wind, battery storage, and policy developments. Save the report to a file."
);

if (result.success) {
  console.log("\n=== Final Report ===");
  console.log(
    typeof result.result === "string"
      ? result.result.substring(0, 500) + "..."
      : JSON.stringify(result.result, null, 2)
  );
} else {
  console.log("Agent failed:", result.error);
}
