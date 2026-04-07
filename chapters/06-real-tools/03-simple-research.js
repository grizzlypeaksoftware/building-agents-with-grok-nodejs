// Chapter 6 — Building Real Tools
// Listing: simple-research.js — minimal research agent: web_search + write_file
// Run: node chapters/06-real-tools/03-simple-research.js

import { ToolRunner } from "../../shared/tool-runner.js";
import { writeFileTool, handleWriteFile } from "./tools/filesystem.js";

const agent = new ToolRunner({
  tools: [writeFileTool, { type: "web_search", web_search: {} }],
  toolHandlers: {
    write_file: handleWriteFile,
  },
  systemPrompt:
    "You are a research assistant. Search the web for information, then save a clear summary to a file.",
  maxIterations: 10,
});

const result = await agent.run(
  "Find out what happened in AI research this past month. Save a summary to research/ai-news.md"
);

console.log(result.response);
