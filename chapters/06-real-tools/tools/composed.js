// Chapter 6 — Building Real Tools
// Composed tool: search_and_summarize uses Grok-with-web-search internally.

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export const searchAndSummarizeTool = {
  type: "function",
  function: {
    name: "search_and_summarize",
    description:
      "Search the web for a topic and return a concise summary with sources. Good for research tasks.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "What to search for",
        },
        maxSources: {
          type: "number",
          description: "Maximum number of sources to include. Defaults to 3.",
        },
      },
      required: ["query"],
    },
  },
};

export async function handleSearchAndSummarize({ query, maxSources = 3 }) {
  try {
    const response = await client.chat.completions.create({
      model: "grok-4-fast",
      messages: [
        {
          role: "system",
          content: `You are a research assistant. Search for the given topic and provide a concise summary (2-3 paragraphs). Include up to ${maxSources} source URLs at the end.`,
        },
        { role: "user", content: query },
      ],
      tools: [{ type: "web_search", web_search: {} }],
    });

    return {
      query,
      summary: response.choices[0].message.content,
      model: "grok-4-fast",
    };
  } catch (err) {
    return { error: `Search and summarize failed: ${err.message}` };
  }
}
