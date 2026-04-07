// Chapter 10 — Persistent Memory and RAG
// Listing: doc_qa_agent.js — interactive Q&A over a directory of markdown files
// Run: node chapters/10-persistent-memory-rag/03-doc-qa-agent.js <path-to-docs>

import * as readline from "node:readline";
import { existsSync } from "node:fs";
import { KnowledgeBase } from "./knowledge-base.js";

const docsPath = process.argv[2];

if (!docsPath || !existsSync(docsPath)) {
  console.log("Usage: node 03-doc-qa-agent.js <path-to-docs-directory>");
  console.log("Example: node 03-doc-qa-agent.js ./docs");
  process.exit(1);
}

const kb = new KnowledgeBase();
await kb.addDirectory(docsPath);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("\nKnowledge base ready. Ask questions about your documents.");
console.log("Type 'quit' to exit, 'sources' to see last search sources.\n");

let lastSources = [];

const ask = () => {
  rl.question("Question: ", async (input) => {
    const trimmed = input.trim();
    if (!trimmed || trimmed.toLowerCase() === "quit") {
      rl.close();
      return;
    }

    if (trimmed.toLowerCase() === "sources") {
      if (lastSources.length === 0) {
        console.log("No previous search.\n");
      } else {
        console.log("\nSources from last query:");
        for (const s of lastSources) {
          console.log(`  ${s.source} — score ${s.score.toFixed(3)}`);
          console.log(`    ${s.excerpt}\n`);
        }
      }
      ask();
      return;
    }

    try {
      const result = await kb.query(trimmed);
      console.log(`\nAnswer: ${result.answer}\n`);
      console.log(`  [${result.sources.length} sources used]\n`);
      lastSources = result.sources;
    } catch (error) {
      console.error(`Error: ${error.message}\n`);
    }

    ask();
  });
};

ask();
