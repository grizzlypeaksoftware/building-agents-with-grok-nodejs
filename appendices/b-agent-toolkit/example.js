// Appendix B — usage example
// One import, full toolkit. Run: node appendices/b-agent-toolkit/example.js

import { GrokClient, ConversationMemory, PromptTemplate } from "./index.js";

const grok = new GrokClient();

const promptTemplate = new PromptTemplate(
  "You are a {{role}}. Answer in at most {{maxSentences}} sentences."
);

const memory = new ConversationMemory({
  systemPrompt: promptTemplate.render({ role: "concise tutor", maxSentences: 2 }),
  strategy: "hybrid",
});

memory.addUserMessage("What is the time complexity of binary search?");
await memory.manage();

const result = await grok.chat(memory.getMessages());
memory.addAssistantMessage(result.content);

console.log("Answer:", result.content);
console.log("Stats:", memory.getStats());
