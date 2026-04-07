// Chapter 2 — Chat Completions and the Basics
// Listing: Max Tokens — capping output length and reading finish_reason
// Run: node chapters/02-chat-completions/08-max-tokens.js

import { GrokClient } from "../../shared/grok-client.js";

const grok = new GrokClient();

// Short answer mode
const response = await grok.chat(
  [{ role: "user", content: "Explain quantum computing" }],
  { maxTokens: 100 }
);

console.log(response.content);
console.log("Finish reason:", response.finishReason);
// finish_reason will be "length" if the model was cut off
