// Chapter 5 — Function Calling
// Listing: multi-tool-demo.js — putting the ToolRunner class to work
// Run: node chapters/05-function-calling/04-multi-tool-demo.js

import { ToolRunner } from "../../shared/tool-runner.js";
import { calculatorTool, getCurrentTimeTool, getWeatherTool } from "./01-tool-schemas.js";
import { toolHandlers } from "./02-tool-handlers.js";

const agent = new ToolRunner({
  tools: [calculatorTool, getCurrentTimeTool, getWeatherTool],
  toolHandlers,
  systemPrompt:
    "You are a helpful assistant. Use your tools to answer questions. Always show your work.",
});

const result = await agent.run(
  "What is the weather in London and San Francisco? Also calculate 1500 / 7 rounded to 2 decimal places."
);

console.log("Response:", result.response);
console.log("Iterations:", result.iterations);
console.log("Tool calls made:", result.totalToolCalls);
