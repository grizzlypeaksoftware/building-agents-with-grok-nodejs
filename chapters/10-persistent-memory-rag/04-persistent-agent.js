// Chapter 10 — Persistent Memory and RAG
// Listing: PersistentMemory + PersistentAgent — facts that survive sessions
// Run: node chapters/10-persistent-memory-rag/04-persistent-agent.js

import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { VectorStore } from "./vector-store.js";
import { grok } from "./embeddings.js";

mkdirSync(resolve("./agent-workspace"), { recursive: true });

class PersistentMemory {
  constructor(storagePath) {
    this.storagePath = storagePath;
    this.store = new VectorStore();
    this.facts = [];

    if (existsSync(storagePath)) {
      this._load();
    }
  }

  async remember(fact, context = "") {
    const entry = {
      text: fact,
      timestamp: new Date().toISOString(),
      context,
    };

    this.facts.push(entry);
    await this.store.addBatch([
      {
        text: fact,
        metadata: { timestamp: entry.timestamp, context },
      },
    ]);

    this._save();
    return entry;
  }

  async recall(query, { topK = 5 } = {}) {
    return this.store.search(query, { topK, threshold: 0.3 });
  }

  async extractAndRemember(conversation) {
    const response = await grok.chat.completions.create({
      model: "grok-4-fast",
      messages: [
        {
          role: "system",
          content: `Extract key facts from this conversation that should be remembered for future sessions.
Return a JSON object with a "facts" array of strings, each being a standalone fact.
Focus on: user preferences, personal info, project details, decisions made, problems solved.
If there are no memorable facts, return {"facts": []}.`,
        },
        { role: "user", content: conversation },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    let facts;
    try {
      const parsed = JSON.parse(response.choices[0].message.content);
      facts = parsed.facts || parsed;
      if (!Array.isArray(facts)) facts = [];
    } catch {
      facts = [];
    }

    for (const fact of facts) {
      await this.remember(fact, "auto-extracted");
    }

    return facts;
  }

  _save() {
    const data = {
      facts: this.facts,
      store: JSON.parse(this.store.serialize()),
    };
    writeFileSync(this.storagePath, JSON.stringify(data, null, 2), "utf-8");
  }

  _load() {
    try {
      const data = JSON.parse(readFileSync(this.storagePath, "utf-8"));
      this.facts = data.facts || [];
      this.store = VectorStore.deserialize(JSON.stringify(data.store));
    } catch {
      this.facts = [];
      this.store = new VectorStore();
    }
  }

  get size() {
    return this.facts.length;
  }
}

class PersistentAgent {
  constructor({ systemPrompt, memoryPath }) {
    this.systemPrompt = systemPrompt;
    this.persistentMemory = new PersistentMemory(memoryPath);
    this.conversationHistory = [];
  }

  async chat(userMessage) {
    const memories = await this.persistentMemory.recall(userMessage, { topK: 3 });

    let enhancedSystemPrompt = this.systemPrompt;
    if (memories.length > 0) {
      const memoryText = memories
        .map((m) => `- ${m.text} (${m.metadata.timestamp})`)
        .join("\n");
      enhancedSystemPrompt += `\n\nRelevant memories from previous sessions:\n${memoryText}`;
    }

    this.conversationHistory.push({ role: "user", content: userMessage });

    const response = await grok.chat.completions.create({
      model: "grok-4",
      messages: [
        { role: "system", content: enhancedSystemPrompt },
        ...this.conversationHistory,
      ],
    });

    const reply = response.choices[0].message.content;
    this.conversationHistory.push({ role: "assistant", content: reply });

    return reply;
  }

  async endSession() {
    if (this.conversationHistory.length < 2) return [];

    const conversationText = this.conversationHistory
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    const extracted = await this.persistentMemory.extractAndRemember(conversationText);

    console.log(`Extracted ${extracted.length} facts for long-term memory.`);
    return extracted;
  }
}

// Demo
const memoryPath = resolve("./agent-workspace/my_agent_memory.json");

const agent = new PersistentAgent({
  systemPrompt: "You are a helpful assistant who remembers details from past conversations.",
  memoryPath,
});

await agent.chat("My name is Jordan and I'm working on a Node.js microservices project.");
await agent.chat("We use PostgreSQL and Redis. The main issue is connection pool exhaustion.");
await agent.endSession();

console.log("\n--- New session ---\n");

const agent2 = new PersistentAgent({
  systemPrompt: "You are a helpful assistant who remembers details from past conversations.",
  memoryPath,
});

const reply = await agent2.chat("Can you remind me what we discussed last time?");
console.log(reply);
