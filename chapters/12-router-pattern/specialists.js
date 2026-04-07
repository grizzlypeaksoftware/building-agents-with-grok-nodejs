// Chapter 12 — The Router Pattern
// Three concrete specialists: research, writing, coding.

import "dotenv/config";
import { SpecialistAgent } from "./specialist-agent.js";

const researchTools = [
  {
    name: "web_search",
    description:
      "Search the web for current information on a topic. Returns titles, URLs, and snippets.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search query" },
        maxResults: {
          type: "number",
          description: "Maximum number of results (1-10)",
          default: 5,
        },
      },
      required: ["query"],
    },
    execute: async ({ query, maxResults = 5 }) => {
      const apiKey = process.env.TAVILY_API_KEY;
      if (!apiKey) {
        return {
          results: [
            {
              title: `Search result for: ${query}`,
              url: "https://example.com",
              snippet: `This is a simulated result. Set TAVILY_API_KEY for real search. Query: ${query}`,
            },
          ],
          note: "Simulated results. Set TAVILY_API_KEY for real web search.",
        };
      }

      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          max_results: Math.min(maxResults, 10),
        }),
      });
      return response.json();
    },
  },
  {
    name: "summarize_url",
    description: "Fetch and summarize the content of a web page",
    parameters: {
      type: "object",
      properties: {
        url: { type: "string", description: "The URL to fetch and summarize" },
      },
      required: ["url"],
    },
    execute: async ({ url }) => {
      try {
        const response = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0 (research agent)" },
          signal: AbortSignal.timeout(10000),
        });
        const html = await response.text();
        const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        return { text: text.substring(0, 3000), truncated: text.length > 3000 };
      } catch (err) {
        return { error: `Failed to fetch URL: ${err.message}` };
      }
    },
  },
];

export const researchAgent = new SpecialistAgent({
  name: "Research Agent",
  description:
    "Searches the web, gathers information, and synthesizes findings on any topic",
  systemPrompt: `You are a thorough research agent. Your job is to find accurate, current information on any topic.

When researching:
1. Search for multiple perspectives on the topic
2. Verify claims by checking multiple sources
3. Synthesize your findings into a clear, organized summary
4. Cite your sources with URLs

Always be honest about the limitations of your findings. If information is uncertain or conflicting, say so.`,
  tools: researchTools,
});

export const writingAgent = new SpecialistAgent({
  name: "Writing Agent",
  description:
    "Creates, edits, and refines written content including articles, emails, reports, and creative writing",
  systemPrompt: `You are an expert writer and editor. You create clear, engaging, well-structured content.

Your capabilities:
- Write articles, blog posts, reports, emails, and documentation
- Edit and improve existing text for clarity, tone, and impact
- Adapt your style to match the requested format and audience
- Structure content with clear headings, logical flow, and strong openings

Writing principles:
- Lead with the most important information
- Use active voice and concrete language
- Keep sentences and paragraphs focused
- Match the tone to the audience (technical, casual, formal, etc.)

When the user provides context or research, use it as source material. When they ask for editing, explain your changes.`,
  tools: [],
  model: "grok-4",
});

const codingTools = [
  {
    name: "execute_code",
    description:
      "Execute JavaScript/Node.js code and return the output. Use for testing, validation, or computation.",
    parameters: {
      type: "object",
      properties: {
        code: { type: "string", description: "The JavaScript code to execute" },
      },
      required: ["code"],
    },
    execute: async ({ code }) => {
      try {
        const logs = [];
        const originalLog = console.log;
        console.log = (...args) => logs.push(args.map(String).join(" "));

        const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
        const fn = new AsyncFunction(code);
        const result = await fn();

        console.log = originalLog;

        return {
          success: true,
          result: result !== undefined ? String(result) : null,
          stdout: logs.join("\n") || null,
        };
      } catch (err) {
        return {
          success: false,
          error: err.message,
          stack: err.stack?.split("\n").slice(0, 3).join("\n"),
        };
      }
    },
  },
  {
    name: "read_file",
    description: "Read the contents of a file from disk",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "The file path to read" },
      },
      required: ["path"],
    },
    execute: async ({ path }) => {
      try {
        const { readFileSync } = await import("node:fs");
        const content = readFileSync(path, "utf-8");
        return { content: content.substring(0, 5000), truncated: content.length > 5000 };
      } catch (err) {
        return { error: err.message };
      }
    },
  },
  {
    name: "write_file",
    description: "Write content to a file on disk",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "The file path to write to" },
        content: { type: "string", description: "The content to write" },
      },
      required: ["path", "content"],
    },
    execute: async ({ path, content }) => {
      try {
        const { writeFileSync } = await import("node:fs");
        writeFileSync(path, content, "utf-8");
        return { success: true, path, bytes: content.length };
      } catch (err) {
        return { error: err.message };
      }
    },
  },
];

export const codingAgent = new SpecialistAgent({
  name: "Coding Agent",
  description: "Writes, debugs, explains, and executes JavaScript/Node.js code",
  systemPrompt: `You are an expert JavaScript/Node.js developer. You write clean, well-structured, production-ready code.

When writing code:
- Use modern ES module syntax (import/export)
- Include error handling
- Add brief comments for complex logic
- Follow Node.js best practices

When debugging:
- Read the error message and stack trace carefully
- Identify the root cause before suggesting fixes
- Test your fix by executing the corrected code

When explaining code:
- Start with what the code does at a high level
- Walk through the important parts
- Highlight any potential issues or improvements

You can execute code to test your solutions. Always verify that code works before presenting it as a solution.`,
  tools: codingTools,
});
