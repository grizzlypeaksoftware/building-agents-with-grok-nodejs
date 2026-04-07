// Chapter 12 — The Router Pattern
// Listing: RoutedConversation REPL — context flows across specialist boundaries
// Run: node chapters/12-router-pattern/02-routed-conversation.js

import * as readline from "node:readline";
import { Router } from "./router.js";
import { researchAgent, writingAgent, codingAgent } from "./specialists.js";

class RoutedConversation {
  constructor({ specialists, model = "grok-4-fast" }) {
    this.router = new Router({ specialists, model });
    this.history = [];
    this.routingLog = [];
  }

  async chat(userMessage) {
    const contextualRequest =
      this.history.length > 0
        ? `[Previous conversation context: ${this._getRecentContext()}]\n\nCurrent request: ${userMessage}`
        : userMessage;

    console.log(`\n[Router] Classifying...`);
    const decision = await this.router.route(contextualRequest);
    console.log(`[Router] → ${decision.agent}: ${decision.reasoning}`);

    const specialist = this.router.specialists.get(decision.agent);
    const result = await specialist.process(
      decision.reformulatedRequest,
      this.history.slice(-6)
    );

    this.history.push({ role: "user", content: userMessage });
    this.history.push({ role: "assistant", content: result.response });

    this.routingLog.push({
      request: userMessage,
      agent: decision.agent,
      reasoning: decision.reasoning,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  _getRecentContext() {
    return this.history
      .slice(-4)
      .map((m) => `${m.role}: ${m.content.substring(0, 200)}`)
      .join("\n");
  }

  getRoutingLog() {
    return this.routingLog;
  }
}

const conversation = new RoutedConversation({
  specialists: [researchAgent, writingAgent, codingAgent],
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("Multi-agent router ready. Type your request.\n");
console.log("Commands: 'quit', 'log' (show routing history)\n");

const ask = () => {
  rl.question("You: ", async (input) => {
    const trimmed = input.trim();
    if (!trimmed || trimmed === "quit") {
      rl.close();
      return;
    }

    if (trimmed === "log") {
      const log = conversation.getRoutingLog();
      console.log("\nRouting Log:");
      for (const entry of log) {
        console.log(`  [${entry.agent}] ${entry.request.substring(0, 60)}`);
        console.log(`    Reason: ${entry.reasoning}\n`);
      }
      ask();
      return;
    }

    try {
      const result = await conversation.chat(trimmed);
      console.log(`\n[${result.agent}]: ${result.response}\n`);
    } catch (error) {
      console.error(`Error: ${error.message}\n`);
    }

    ask();
  });
};

ask();
