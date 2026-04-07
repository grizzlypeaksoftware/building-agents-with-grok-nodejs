// Chapter 6 — Building Real Tools
// Listing: research-agent.js — full research agent combining file system,
// HTTP, database, composed search, and Grok's built-in web search.
// Run: node chapters/06-real-tools/02-research-agent.js

import { ToolRunner } from "../../shared/tool-runner.js";
import {
  readFileTool,
  writeFileTool,
  listDirectoryTool,
  handleReadFile,
  handleWriteFile,
  handleListDirectory,
} from "./tools/filesystem.js";
import { fetchUrlTool, handleFetchUrl } from "./tools/http.js";
import {
  queryDatabaseTool,
  executeSqlTool,
  listTablesTool,
  handleQueryDatabase,
  handleExecuteSql,
  handleListTables,
} from "./tools/database.js";
import { searchAndSummarizeTool, handleSearchAndSummarize } from "./tools/composed.js";

const tools = [
  readFileTool,
  writeFileTool,
  listDirectoryTool,
  fetchUrlTool,
  queryDatabaseTool,
  executeSqlTool,
  listTablesTool,
  searchAndSummarizeTool,
  { type: "web_search", web_search: {} },
];

const toolHandlers = {
  read_file: handleReadFile,
  write_file: handleWriteFile,
  list_directory: handleListDirectory,
  fetch_url: handleFetchUrl,
  query_database: handleQueryDatabase,
  execute_sql: handleExecuteSql,
  list_tables: handleListTables,
  search_and_summarize: handleSearchAndSummarize,
};

const systemPrompt = `You are a research agent. Your job is to research topics thoroughly and save your findings.

Your workflow:
1. Search the web or fetch specific URLs to gather information
2. Analyze and synthesize what you find
3. Save your research notes to files in the workspace
4. If asked, store structured data in the database

Always cite your sources. Be thorough but concise. Save your work as you go — do not wait until the end to write files.

When saving research, use this structure:
- research/[topic]/summary.md — Main findings
- research/[topic]/sources.md — List of sources with URLs
- research/[topic]/raw_data.json — Any structured data collected`;

const agent = new ToolRunner({
  tools,
  toolHandlers,
  systemPrompt,
  maxIterations: 15,
  model: "grok-4",
});

const result = await agent.run(
  "Research the current state of solid-state batteries for electric vehicles. " +
    "Find out which companies are leading development, expected timelines for " +
    "commercial availability, and key technical challenges. Save your findings to files."
);

console.log("\n=== Agent Response ===");
console.log(result.response);
console.log(`\nCompleted in ${result.iterations} iterations with ${result.totalToolCalls} tool calls`);
