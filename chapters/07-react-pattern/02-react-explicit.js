// Chapter 7 — The ReAct Pattern
// Listing: react-agent-explicit.js — explicit Thought/Action/Observation prompting
// Run: node chapters/07-react-pattern/02-react-explicit.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

class ExplicitReActAgent {
  constructor({ tools = {}, maxIterations = 10, model = "grok-4" } = {}) {
    this.tools = tools;
    this.maxIterations = maxIterations;
    this.model = model;
  }

  buildSystemPrompt() {
    const toolDescriptions = Object.entries(this.tools)
      .map(([name, { description, parameters }]) => {
        const params = parameters
          ? Object.entries(parameters)
              .map(([key, desc]) => `  - ${key}: ${desc}`)
              .join("\n")
          : "  (no parameters)";
        return `${name}: ${description}\n  Parameters:\n${params}`;
      })
      .join("\n\n");

    return `You are a reasoning agent that solves problems step by step.

You have access to these tools:

${toolDescriptions}

For every step, you MUST use exactly this format:

Thought: [Your reasoning about what you know and what you need to find out next]
Action: [tool_name]
Action Input: [JSON object with the tool parameters]

After you receive an observation, think again and decide your next step.

When you have enough information to answer the question fully, respond with:

Thought: [Your final reasoning]
FINAL ANSWER: [Your complete answer to the original question]

Rules:
- Always start with a Thought before taking an Action
- Use exactly one Action per step
- Never make up information — always use tools to verify facts
- Always end with FINAL ANSWER when you have sufficient information`;
  }

  parseAgentResponse(text) {
    const finalMatch = text.match(/FINAL ANSWER:\s*([\s\S]+)/);
    if (finalMatch) {
      return { type: "final", answer: finalMatch[1].trim() };
    }

    const actionMatch = text.match(/Action:\s*(\w+)/);
    const inputMatch = text.match(/Action Input:\s*(\{[\s\S]*?\})/);
    const thoughtMatch = text.match(/Thought:\s*([\s\S]*?)(?=\nAction:)/);

    if (actionMatch && inputMatch) {
      let params;
      try {
        params = JSON.parse(inputMatch[1]);
      } catch {
        params = { raw: inputMatch[1] };
      }

      return {
        type: "action",
        thought: thoughtMatch ? thoughtMatch[1].trim() : "",
        action: actionMatch[1],
        params,
      };
    }

    return { type: "final", answer: text };
  }

  async executeTool(name, params) {
    const tool = this.tools[name];
    if (!tool) {
      return `Error: Unknown tool "${name}". Available tools: ${Object.keys(this.tools).join(", ")}`;
    }

    try {
      const result = await Promise.resolve(tool.handler(params));
      return typeof result === "string" ? result : JSON.stringify(result, null, 2);
    } catch (err) {
      return `Error executing ${name}: ${err.message}`;
    }
  }

  async run(question) {
    const messages = [
      { role: "system", content: this.buildSystemPrompt() },
      { role: "user", content: question },
    ];

    const trace = [];
    let iterations = 0;

    while (iterations < this.maxIterations) {
      iterations++;

      const response = await client.chat.completions.create({
        model: this.model,
        messages,
        temperature: 0.2,
      });

      const text = response.choices[0].message.content;
      messages.push({ role: "assistant", content: text });

      const parsed = this.parseAgentResponse(text);

      if (parsed.type === "final") {
        trace.push({ type: "final", thought: parsed.answer });
        return { answer: parsed.answer, trace, iterations };
      }

      trace.push({
        type: "action",
        thought: parsed.thought,
        action: parsed.action,
        params: parsed.params,
      });

      console.log(`[Step ${iterations}]`);
      console.log(`  Thought: ${parsed.thought}`);
      console.log(`  Action: ${parsed.action}(${JSON.stringify(parsed.params)})`);

      const observation = await this.executeTool(parsed.action, parsed.params);

      console.log(`  Observation: ${observation.substring(0, 200)}...`);

      trace.push({ type: "observation", content: observation });

      messages.push({
        role: "user",
        content: `Observation: ${observation}`,
      });
    }

    return {
      answer: "Maximum iterations reached without a final answer.",
      trace,
      iterations,
    };
  }
}

const tools = {
  web_search: {
    description: "Search the web for current information",
    parameters: {
      query: "The search query string",
    },
    handler({ query }) {
      const mockResults = {
        "world cup winner 2022":
          "Argentina won the 2022 FIFA World Cup, defeating France in the final.",
        "capital argentina": "Buenos Aires is the capital of Argentina.",
        "population buenos aires":
          "Buenos Aires has a population of approximately 3.1 million (city proper) or 15.6 million (metropolitan area).",
      };
      const key = Object.keys(mockResults).find(
        (k) =>
          query.toLowerCase().includes(k) ||
          k.includes(query.toLowerCase().substring(0, 15))
      );
      return key ? mockResults[key] : `No results for "${query}"`;
    },
  },
  calculate: {
    description: "Evaluate a math expression",
    parameters: {
      expression: "The mathematical expression to evaluate",
    },
    handler({ expression }) {
      try {
        return { result: new Function(`return (${expression})`)() };
      } catch (err) {
        return { error: err.message };
      }
    },
  },
};

const agent = new ExplicitReActAgent({ tools, maxIterations: 8 });

const result = await agent.run(
  "What is the population of the capital of the country that won the most recent World Cup?"
);

console.log("\n=== Final Answer ===");
console.log(result.answer);
console.log(`\nCompleted in ${result.iterations} iterations`);
console.log("\n=== Reasoning Trace ===");
result.trace.forEach((step, i) => {
  if (step.type === "action") {
    console.log(`Step ${i + 1}: ${step.thought}`);
    console.log(`  -> ${step.action}(${JSON.stringify(step.params)})`);
  } else if (step.type === "observation") {
    console.log(`  <- ${step.content.substring(0, 100)}`);
  } else {
    console.log(`Final: ${step.thought.substring(0, 100)}`);
  }
});
