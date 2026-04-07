// Chapter 10 — Persistent Memory and RAG
// Listing: SQLiteVectorStore — persisted vector store for tens of thousands of chunks
// Run: node chapters/10-persistent-memory-rag/05-sqlite-vector-store.js

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { getEmbedding, getEmbeddings, cosineSimilarity } from "./embeddings.js";

mkdirSync(resolve("./agent-workspace"), { recursive: true });

class SQLiteVectorStore {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        embedding BLOB NOT NULL,
        metadata TEXT DEFAULT '{}'
      )
    `);

    this.insertStmt = this.db.prepare(
      "INSERT INTO documents (id, text, embedding, metadata) VALUES (?, ?, ?, ?)"
    );
    this.allStmt = this.db.prepare("SELECT * FROM documents");
  }

  async addBatch(items) {
    const texts = items.map((i) => i.text);
    const embeddings = await getEmbeddings(texts);
    const ids = [];

    const insert = this.db.transaction(() => {
      for (let i = 0; i < items.length; i++) {
        const id = `doc_${Date.now()}_${i}`;
        const embeddingBuffer = Buffer.from(new Float32Array(embeddings[i]).buffer);
        this.insertStmt.run(
          id,
          items[i].text,
          embeddingBuffer,
          JSON.stringify(items[i].metadata || {})
        );
        ids.push(id);
      }
    });

    insert();
    return ids;
  }

  async search(query, { topK = 5, threshold = 0.25 } = {}) {
    const queryEmbedding = await getEmbedding(query);
    const rows = this.allStmt.all();

    return rows
      .map((row) => {
        const embedding = Array.from(new Float32Array(row.embedding.buffer));
        return {
          text: row.text,
          metadata: JSON.parse(row.metadata),
          score: cosineSimilarity(queryEmbedding, embedding),
        };
      })
      .filter((d) => d.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  get size() {
    const row = this.db.prepare("SELECT COUNT(*) as count FROM documents").get();
    return row.count;
  }

  close() {
    this.db.close();
  }
}

// Demo
const store = new SQLiteVectorStore(resolve("./agent-workspace/vectors.db"));

if (store.size === 0) {
  await store.addBatch([
    { text: "PostgreSQL connection pooling with pgBouncer.", metadata: { source: "pg.md" } },
    { text: "Redis is a key-value store often used for caching.", metadata: { source: "redis.md" } },
    { text: "Connection pool sizing depends on CPU cores and workload.", metadata: { source: "perf.md" } },
  ]);
  console.log("Indexed 3 documents.");
}

console.log(`Store size: ${store.size}`);
const results = await store.search("how big should my db pool be?");
for (const r of results) {
  console.log(`[${r.score.toFixed(3)}] ${r.text} (${r.metadata.source})`);
}

store.close();
