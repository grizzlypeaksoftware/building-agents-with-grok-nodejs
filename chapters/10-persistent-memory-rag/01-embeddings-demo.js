// Chapter 10 — Persistent Memory and RAG
// Listing: get an embedding and compare cosine similarity of three texts
// Run: node chapters/10-persistent-memory-rag/01-embeddings-demo.js

import { getEmbedding, cosineSimilarity } from "./embeddings.js";

const v1 = await getEmbedding("PostgreSQL connection pooling");
const v2 = await getEmbedding("database connection pool configuration");
const v3 = await getEmbedding("chocolate cake recipe");

console.log(`Dimensions: ${v1.length}`);
console.log(`v1 vs v2 (similar): ${cosineSimilarity(v1, v2).toFixed(3)}`);
console.log(`v1 vs v3 (unrelated): ${cosineSimilarity(v1, v3).toFixed(3)}`);
