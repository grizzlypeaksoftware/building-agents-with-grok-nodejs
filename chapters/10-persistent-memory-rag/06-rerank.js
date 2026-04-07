// Chapter 10 — Persistent Memory and RAG
// Listing: rerankResults — let Grok pick the most relevant N results
// Run: node chapters/10-persistent-memory-rag/06-rerank.js

import { VectorStore } from "./vector-store.js";
import { grok } from "./embeddings.js";

async function rerankResults(question, results, topK = 3) {
  const numbered = results
    .map((r, i) => `[${i + 1}] ${r.text.substring(0, 300)}`)
    .join("\n\n");

  const response = await grok.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content: `Given a question and numbered search results, return a JSON object {"rankings": [...]} listing the numbers of the ${topK} most relevant results in order. Example: {"rankings": [3, 1, 7]}`,
      },
      {
        role: "user",
        content: `Question: ${question}\n\nResults:\n${numbered}`,
      },
    ],
    temperature: 0,
    response_format: { type: "json_object" },
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content);
    const indices = (parsed.rankings || parsed.results || parsed).map((n) => n - 1);
    return indices.filter((i) => i >= 0 && i < results.length).map((i) => results[i]);
  } catch {
    return results.slice(0, topK);
  }
}

const store = new VectorStore();
await store.addBatch([
  { text: "PostgreSQL supports connection pooling via pgBouncer.", metadata: { source: "a" } },
  { text: "Redis is commonly used for caching.", metadata: { source: "b" } },
  { text: "Pool size should be roughly 2x your CPU cores.", metadata: { source: "c" } },
  { text: "Connection limits in PostgreSQL are set with max_connections.", metadata: { source: "d" } },
  { text: "Express.js sessions can be stored in Redis.", metadata: { source: "e" } },
]);

const initial = await store.search("How do I size a database connection pool?", { topK: 5 });
console.log("Initial results:");
initial.forEach((r) => console.log(`  [${r.score.toFixed(3)}] ${r.text}`));

const reranked = await rerankResults(
  "How do I size a database connection pool?",
  initial,
  3
);
console.log("\nReranked top 3:");
reranked.forEach((r) => console.log(`  ${r.text}`));
