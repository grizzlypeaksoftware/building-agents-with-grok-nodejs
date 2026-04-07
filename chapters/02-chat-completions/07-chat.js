// Chapter 2 — Chat Completions and the Basics
// Listing: chat.js — terminal-based chat interface with /commands.
// Run: node chapters/02-chat-completions/07-chat.js

import "dotenv/config";
import readline from "readline";
import { GrokClient } from "../../shared/grok-client.js";

const grok = new GrokClient({ temperature: 0.3 });

const conversationHistory = [
  {
    role: "system",
    content:
      "You are a helpful programming assistant. You give clear, concise answers " +
      "with code examples when appropriate. You ask clarifying questions when " +
      "a request is ambiguous.",
  },
];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function prompt() {
  rl.question("\nYou: ", async (input) => {
    const trimmed = input.trim();

    if (!trimmed) {
      prompt();
      return;
    }

    // Special commands
    if (trimmed.toLowerCase() === "/quit" || trimmed.toLowerCase() === "/exit") {
      console.log("\nGoodbye!");
      grok.printUsageReport();
      rl.close();
      return;
    }

    if (trimmed.toLowerCase() === "/usage") {
      grok.printUsageReport();
      prompt();
      return;
    }

    if (trimmed.toLowerCase() === "/clear") {
      // Keep system message, clear conversation
      conversationHistory.length = 1;
      console.log("Conversation cleared.");
      prompt();
      return;
    }

    if (trimmed.toLowerCase() === "/history") {
      console.log(`\nConversation has ${conversationHistory.length} messages:`);
      for (const msg of conversationHistory) {
        const preview =
          msg.content.length > 80
            ? msg.content.substring(0, 80) + "..."
            : msg.content;
        console.log(`  [${msg.role}] ${preview}`);
      }
      prompt();
      return;
    }

    // Add user message to history
    conversationHistory.push({ role: "user", content: trimmed });

    // Stream the response
    process.stdout.write("\nGrok: ");
    try {
      const result = await grok.stream(conversationHistory);

      // Add assistant response to history
      conversationHistory.push({ role: "assistant", content: result.content });

      console.log(); // Newline after streaming
    } catch (error) {
      console.error(`\nError: ${error.message}`);
      // Remove the failed user message from history
      conversationHistory.pop();
    }

    prompt();
  });
}

console.log("Chat with Grok (type /quit to exit, /usage for token stats, /clear to reset)");
console.log("---");
prompt();
