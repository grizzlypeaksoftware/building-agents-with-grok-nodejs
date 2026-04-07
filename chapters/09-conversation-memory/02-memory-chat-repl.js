// Chapter 9 — Conversation Memory
// Listing: MemoryChat REPL using ConversationMemory + hybrid strategy
// Run: node chapters/09-conversation-memory/02-memory-chat-repl.js

import "dotenv/config";
import OpenAI from "openai";
import * as readline from "readline";
import { ConversationMemory } from "../../shared/conversation-memory.js";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

class MemoryChat {
  constructor(options = {}) {
    const {
      systemPrompt = "You are a helpful assistant with excellent memory. Reference previous parts of our conversation when relevant.",
      strategy = "hybrid",
      maxTokens = 50000,
      model = "grok-4",
    } = options;

    this.model = model;
    this.memory = new ConversationMemory({
      systemPrompt,
      strategy,
      maxTokens,
      recentWindowSize: 20,
      summarizeThreshold: 0.7,
    });
  }

  async chat(userMessage) {
    this.memory.addUserMessage(userMessage);
    await this.memory.manage();

    const response = await client.chat.completions.create({
      model: this.model,
      messages: this.memory.getMessages(),
    });

    const reply = response.choices[0].message.content;
    this.memory.addAssistantMessage(reply);

    return {
      reply,
      stats: this.memory.getStats(),
      usage: response.usage,
    };
  }
}

const chat = new MemoryChat({
  systemPrompt: `You are a friendly assistant who pays attention to details.
When the user shares personal information (name, location, preferences),
remember it and reference it naturally in later responses.
Be concise but warm.`,
  strategy: "hybrid",
  maxTokens: 30000,
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("Chat started. Type 'quit' to exit, 'stats' for memory stats.\n");

const ask = () => {
  rl.question("You: ", async (input) => {
    const trimmed = input.trim();
    if (trimmed.toLowerCase() === "quit") {
      rl.close();
      return;
    }

    if (trimmed.toLowerCase() === "stats") {
      console.log("\nMemory Stats:", JSON.stringify(chat.memory.getStats(), null, 2), "\n");
      ask();
      return;
    }

    try {
      const { reply, stats } = await chat.chat(trimmed);
      console.log(`\nAssistant: ${reply}`);
      console.log(
        `  [tokens: ~${stats.estimatedTokens} | messages: ${stats.currentMessages} | summarizations: ${stats.summarizationCount}]\n`
      );
    } catch (error) {
      console.error(`Error: ${error.message}\n`);
    }

    ask();
  });
};

ask();
