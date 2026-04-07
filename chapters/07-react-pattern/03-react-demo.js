// Chapter 7 — The ReAct Pattern
// Listing: react-demo.js — production ReActAgent class in action
// Run: node chapters/07-react-pattern/03-react-demo.js

import { ReActAgent } from "../../shared/react-agent.js";

const tools = [
  {
    type: "function",
    function: {
      name: "web_search",
      description: "Search the web for information. Returns relevant results.",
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
      name: "calculate",
      description: "Evaluate a math expression.",
      parameters: {
        type: "object",
        properties: {
          expression: { type: "string", description: "Math expression" },
        },
        required: ["expression"],
      },
    },
  },
];

const toolHandlers = {
  web_search({ query }) {
    console.log(`  [search] "${query}"`);
    const facts = {
      "tallest building world":
        "The Burj Khalifa in Dubai is the tallest building in the world at 828 meters (2,717 feet).",
      "burj khalifa floors": "The Burj Khalifa has 163 floors above ground.",
      "burj khalifa height meters": "The Burj Khalifa stands 828 meters tall.",
      "eiffel tower height": "The Eiffel Tower is 330 meters tall.",
    };
    const match = Object.entries(facts).find(
      ([k]) =>
        query.toLowerCase().includes(k) ||
        k.split(" ").every((w) => query.toLowerCase().includes(w))
    );
    return match
      ? { answer: match[1] }
      : { answer: `Searching for "${query}"... no specific results found.` };
  },

  calculate({ expression }) {
    const result = new Function(`return (${expression})`)();
    return { result };
  },
};

const agent = new ReActAgent({
  tools,
  toolHandlers,
  maxIterations: 8,
  onStep(step) {
    if (step.type === "iteration") {
      console.log(`\n--- Iteration ${step.iteration} ---`);
    }
  },
});

const result = await agent.run(
  "How many Eiffel Towers would you need to stack to reach the height of the Burj Khalifa?"
);

console.log("\n=== Answer ===");
console.log(result.response);
console.log(
  `Reason: ${result.reason}, Iterations: ${result.iterations}, Tool calls: ${result.totalToolCalls}`
);
