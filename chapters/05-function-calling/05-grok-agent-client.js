// Chapter 5 — Function Calling
// Listing: GrokAgentClient — small wrapper around ToolRunner with registerTool()
// Run: node chapters/05-function-calling/05-grok-agent-client.js

import { ToolRunner } from "../../shared/tool-runner.js";
import { calculatorTool, getCurrentTimeTool, getWeatherTool } from "./01-tool-schemas.js";
import { executeCalculate, executeGetCurrentTime, executeGetWeather } from "./02-tool-handlers.js";

class GrokAgentClient {
  constructor(config = {}) {
    this.runner = new ToolRunner(config);
  }

  registerTool(toolSchema, handler) {
    this.runner.tools.push(toolSchema);
    this.runner.toolHandlers[toolSchema.function.name] = handler;
  }

  async ask(question, history = []) {
    return this.runner.run(question, history);
  }
}

const agent = new GrokAgentClient({
  systemPrompt: "You are a research assistant with access to tools.",
});

agent.registerTool(calculatorTool, executeCalculate);
agent.registerTool(getCurrentTimeTool, executeGetCurrentTime);
agent.registerTool(getWeatherTool, executeGetWeather);

const result = await agent.ask("What time is it in Tokyo?");
console.log(result.response);
