// Chapter 2 — Chat Completions and the Basics
// Listing: test-client.js — exercises the GrokClient class introduced in this chapter.
// The class itself lives in shared/grok-client.js and is reused for the rest of the book.
// Run: node chapters/02-chat-completions/06-test-grok-client.js

import { GrokClient } from "../../shared/grok-client.js";

async function main() {
  const grok = new GrokClient();

  // Simple question
  const result = await grok.ask("What is the fastest sorting algorithm?");
  console.log("Answer:", result.content);
  console.log("Tokens used:", result.usage.total_tokens);

  // Streaming
  console.log("\nStreaming response:");
  await grok.stream([
    {
      role: "system",
      content: "Explain things in exactly three sentences.",
    },
    {
      role: "user",
      content: "How does garbage collection work in JavaScript?",
    },
  ]);

  console.log();

  // Usage report
  grok.printUsageReport();
}

main();
