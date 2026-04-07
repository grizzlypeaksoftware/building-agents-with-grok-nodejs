// Chapter 10 — Persistent Memory and RAG
// Listing: VectorStore semantic search
// Run: node chapters/10-persistent-memory-rag/02-vector-store-demo.js

import { VectorStore } from "./vector-store.js";

const store = new VectorStore();

await store.add("PostgreSQL supports connection pooling through pgBouncer.", {
  source: "postgres-docs.md",
  section: "Connection Pooling",
});

await store.add("Redis can be used as a session store for Express applications.", {
  source: "redis-docs.md",
  section: "Session Management",
});

await store.add("Connection pool sizes should match your CPU core count.", {
  source: "performance-guide.md",
  section: "Tuning",
});

const results = await store.search("How should I size my database connection pool?");
for (const result of results) {
  console.log(`[${result.score.toFixed(3)}] ${result.text}`);
  console.log(`  Source: ${result.metadata.source}\n`);
}
