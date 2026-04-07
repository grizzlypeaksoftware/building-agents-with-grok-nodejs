// Chapter 9 — Conversation Memory
// Listing: serializing/deserializing ConversationMemory to disk
// Run: node chapters/09-conversation-memory/04-serialize.js

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { ConversationMemory } from "../../shared/conversation-memory.js";

function saveConversation(memory, filepath) {
  writeFileSync(filepath, memory.serialize(), "utf-8");
}

function loadConversation(filepath) {
  if (!existsSync(filepath)) return null;
  const json = readFileSync(filepath, "utf-8");
  return ConversationMemory.deserialize(json);
}

mkdirSync("./agent-workspace", { recursive: true });
const path = "./agent-workspace/conversation_state.json";

// Build a conversation
const memory = new ConversationMemory({
  systemPrompt: "You are helpful.",
  strategy: "hybrid",
});
memory.addUserMessage("Hi, I'm Sam.");
memory.addAssistantMessage("Hi Sam! How can I help?");
memory.addUserMessage("What's the time complexity of quicksort?");
memory.addAssistantMessage("Average O(n log n), worst case O(n^2).");

console.log("Before save:", memory.getStats());
saveConversation(memory, path);
console.log("Saved to", path);

const restored = loadConversation(path);
console.log("After restore:", restored.getStats());
console.log("Last message:", restored.messages[restored.messages.length - 1]);
