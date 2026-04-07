// Chapter 10 — Persistent Memory and RAG
// In-memory VectorStore with cosine similarity, batch embedding, serialization.

import { getEmbedding, getEmbeddings, cosineSimilarity } from "./embeddings.js";

export class VectorStore {
  constructor() {
    this.documents = []; // { id, text, embedding, metadata }
  }

  async add(text, metadata = {}) {
    const id = `doc_${this.documents.length}_${Date.now()}`;
    const embedding = await getEmbedding(text);

    this.documents.push({ id, text, embedding, metadata });
    return id;
  }

  async addBatch(items) {
    const texts = items.map((item) => item.text);
    const embeddings = await getEmbeddings(texts);

    const ids = [];
    for (let i = 0; i < items.length; i++) {
      const id = `doc_${this.documents.length}_${Date.now()}_${i}`;
      this.documents.push({
        id,
        text: items[i].text,
        embedding: embeddings[i],
        metadata: items[i].metadata || {},
      });
      ids.push(id);
    }

    return ids;
  }

  async search(query, { topK = 5, threshold = 0.0 } = {}) {
    if (this.documents.length === 0) return [];

    const queryEmbedding = await getEmbedding(query);

    const scored = this.documents.map((doc) => ({
      ...doc,
      score: cosineSimilarity(queryEmbedding, doc.embedding),
    }));

    return scored
      .filter((doc) => doc.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map(({ embedding, ...rest }) => rest);
  }

  get size() {
    return this.documents.length;
  }

  serialize() {
    return JSON.stringify(this.documents);
  }

  static deserialize(json) {
    const store = new VectorStore();
    store.documents = JSON.parse(json);
    return store;
  }
}
