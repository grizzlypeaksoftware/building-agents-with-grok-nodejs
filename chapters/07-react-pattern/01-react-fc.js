// Chapter 7 — The ReAct Pattern
// Listing: react-agent-fc.js — ReAct via function calling + reasoning system prompt
// Run: node chapters/07-react-pattern/01-react-fc.js

import { ToolRunner } from "../../shared/tool-runner.js";

const tools = [
  {
    type: "function",
    function: {
      name: "web_search",
      description:
        "Search the web for information. Returns relevant results with titles, snippets, and URLs.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "The search query" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate",
      description: "Evaluate a mathematical expression. Supports +, -, *, /, ** (power), parentheses.",
      parameters: {
        type: "object",
        properties: {
          expression: { type: "string", description: "Math expression to evaluate" },
        },
        required: ["expression"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "lookup_fact",
      description: "Look up a specific fact from a knowledge base. Returns the fact if found.",
      parameters: {
        type: "object",
        properties: {
          topic: { type: "string", description: "The topic or entity to look up" },
          question: { type: "string", description: "The specific question about the topic" },
        },
        required: ["topic"],
      },
    },
  },
];

const toolHandlers = {
  web_search({ query }) {
    const mockResults = {
      "2022 FIFA World Cup winner": {
        results: [
          {
            title: "Argentina wins 2022 FIFA World Cup",
            snippet:
              "Argentina defeated France in a penalty shootout to win the 2022 FIFA World Cup in Qatar.",
          },
          {
            title: "FIFA World Cup 2022 Final",
            snippet:
              "Lionel Messi led Argentina to victory in the 2022 World Cup final on December 18, 2022.",
          },
        ],
      },
      "capital of Argentina": {
        results: [
          {
            title: "Buenos Aires - Capital of Argentina",
            snippet: "Buenos Aires is the capital and largest city of Argentina.",
          },
        ],
      },
      "population of Buenos Aires": {
        results: [
          {
            title: "Buenos Aires Population",
            snippet:
              "The city of Buenos Aires has a population of approximately 3.1 million. The greater Buenos Aires metropolitan area has about 15.6 million residents.",
          },
        ],
      },
    };

    const key = Object.keys(mockResults).find(
      (k) =>
        query.toLowerCase().includes(k.toLowerCase()) ||
        k.toLowerCase().includes(query.toLowerCase())
    );

    if (key) return mockResults[key];
    return { results: [{ title: "No results", snippet: `No results found for "${query}"` }] };
  },

  calculate({ expression }) {
    if (!/^[\d\s+\-*/().]+$/.test(expression)) {
      return { error: "Invalid expression" };
    }
    try {
      const result = new Function(`return (${expression})`)();
      return { result };
    } catch (err) {
      return { error: err.message };
    }
  },

  lookup_fact({ topic }) {
    return {
      result: `No specific fact found for "${topic}". Try web_search for broader results.`,
    };
  },
};

const reactSystemPrompt = `You are a reasoning agent that solves problems step by step.

For each step:
1. Think about what you know and what you still need to find out
2. Choose the most appropriate tool to get the next piece of information
3. After receiving the result, evaluate whether you have enough to answer

Break complex questions into sub-questions. Solve each sub-question before moving to the next.

When you have gathered all the information needed, provide a clear, direct final answer.`;

const agent = new ToolRunner({
  tools,
  toolHandlers,
  systemPrompt: reactSystemPrompt,
  maxIterations: 10,
  model: "grok-4",
});

const result = await agent.run(
  "What is the population of the capital of the country that won the most recent World Cup?"
);

console.log("Answer:", result.response);
console.log("Iterations:", result.iterations);
console.log("Tool calls:", result.totalToolCalls);
