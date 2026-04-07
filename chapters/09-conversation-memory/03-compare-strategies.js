// Chapter 9 — Conversation Memory
// Listing: compareStrategies — run all three memory strategies side by side
// Run: node chapters/09-conversation-memory/03-compare-strategies.js

import { ConversationMemory } from "../../shared/conversation-memory.js";

async function testMemoryStrategy(strategy, turns = 100) {
  const memory = new ConversationMemory({
    systemPrompt: "You are a helpful assistant.",
    strategy,
    maxTokens: 20000,
    maxMessages: 30,
    recentWindowSize: 15,
  });

  const testMessages = [
    "My name is Jordan.",
    "I'm building a Node.js application.",
    "It connects to a PostgreSQL database.",
    "I'm having trouble with connection pooling.",
    "Can you explain connection pool sizing?",
    "I'm running on AWS ECS with 4 containers.",
    "Each container gets about 2GB of memory.",
    "The database server has max_connections set to 100.",
    "I'm seeing timeout errors during peak traffic.",
    "Peak traffic is about 500 requests per second.",
  ];

  console.log(`\nTesting strategy: ${strategy}`);
  console.log("=".repeat(50));

  for (let i = 0; i < turns; i++) {
    const msg = testMessages[i % testMessages.length];
    memory.addUserMessage(msg);
    memory.addAssistantMessage(`Response to: ${msg.substring(0, 30)}...`);
    await memory.manage();

    if ((i + 1) % 20 === 0) {
      const stats = memory.getStats();
      console.log(
        `Turn ${i + 1}: ${stats.estimatedTokens} tokens, ` +
          `${stats.currentMessages} messages, ` +
          `${stats.summarizationCount} summarizations`
      );
    }
  }

  const finalStats = memory.getStats();
  console.log(`\nFinal: ${JSON.stringify(finalStats, null, 2)}`);

  const messages = memory.getMessages();
  const fullContext = messages.map((m) => m.content || "").join(" ");
  const remembersName = fullContext.includes("Jordan");
  const remembersDB = fullContext.includes("PostgreSQL") || fullContext.includes("database");

  console.log(`Remembers name: ${remembersName}`);
  console.log(`Remembers DB context: ${remembersDB}`);

  return finalStats;
}

async function compareStrategies() {
  const results = {};
  for (const strategy of ["sliding", "summarization", "hybrid"]) {
    results[strategy] = await testMemoryStrategy(strategy, 100);
  }

  console.log("\n\nComparison:");
  console.log("-".repeat(60));
  for (const [strategy, stats] of Object.entries(results)) {
    console.log(
      `${strategy.padEnd(15)} | tokens: ${String(stats.estimatedTokens).padStart(6)} | ` +
        `messages: ${String(stats.currentMessages).padStart(3)} | ` +
        `summarizations: ${stats.summarizationCount}`
    );
  }
}

compareStrategies().catch(console.error);
