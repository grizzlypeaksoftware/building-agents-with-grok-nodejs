// Chapter 10 — Persistent Memory and RAG
// KnowledgeBase: ingest, chunk, embed, search, and answer with Grok.

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";
import { VectorStore } from "./vector-store.js";
import { chunkText, chunkMarkdown, grok } from "./embeddings.js";

export class KnowledgeBase {
  constructor({ grokModel = "grok-4", embeddingModel = "text-embedding-3-small" } = {}) {
    this.store = new VectorStore();
    this.grokModel = grokModel;
    this.embeddingModel = embeddingModel;
    this.documentIndex = new Map();
  }

  async addDocument(text, metadata = {}) {
    const source = metadata.source || `doc_${this.documentIndex.size}`;
    const chunks = metadata.isMarkdown
      ? chunkMarkdown(text)
      : chunkText(text).map((t) => ({ text: t, header: null }));

    const items = chunks.map((chunk, i) => ({
      text: typeof chunk === "string" ? chunk : chunk.text,
      metadata: {
        source,
        chunkIndex: i,
        totalChunks: chunks.length,
        header: chunk.header || null,
        ...metadata,
      },
    }));

    const ids = await this.store.addBatch(items);

    this.documentIndex.set(source, {
      chunkCount: chunks.length,
      documentIds: ids,
      metadata,
    });

    return { source, chunksCreated: chunks.length, ids };
  }

  async addFile(filepath) {
    const text = readFileSync(filepath, "utf-8");
    const filename = basename(filepath);
    const isMarkdown = filepath.endsWith(".md");

    return this.addDocument(text, { source: filename, filepath, isMarkdown });
  }

  async addDirectory(dirPath, { pattern = ".md" } = {}) {
    const files = readdirSync(dirPath).filter((f) => f.endsWith(pattern));
    const results = [];

    for (const file of files) {
      const filepath = join(dirPath, file);
      const result = await this.addFile(filepath);
      results.push(result);
      console.log(`Indexed: ${file} (${result.chunksCreated} chunks)`);
    }

    return results;
  }

  async search(query, { topK = 5, threshold = 0.3 } = {}) {
    return this.store.search(query, { topK, threshold });
  }

  async query(question, { topK = 5, systemPrompt = null } = {}) {
    const results = await this.search(question, { topK });

    if (results.length === 0) {
      return {
        answer: "I don't have enough information in my knowledge base to answer that question.",
        sources: [],
        context: "",
      };
    }

    const context = results
      .map(
        (r, i) =>
          `[Source ${i + 1}: ${r.metadata.source}${
            r.metadata.header ? " - " + r.metadata.header : ""
          }]\n${r.text}`
      )
      .join("\n\n---\n\n");

    const defaultSystemPrompt = `You are a knowledgeable assistant. Answer the user's question using ONLY the provided context documents. If the context doesn't contain enough information to fully answer the question, say so clearly.

When referencing information, mention which source it came from. Be specific and accurate.`;

    const response = await grok.chat.completions.create({
      model: this.grokModel,
      messages: [
        { role: "system", content: systemPrompt || defaultSystemPrompt },
        {
          role: "user",
          content: `Context documents:\n\n${context}\n\n---\n\nQuestion: ${question}`,
        },
      ],
      temperature: 0.3,
    });

    return {
      answer: response.choices[0].message.content,
      sources: results.map((r) => ({
        source: r.metadata.source,
        header: r.metadata.header,
        score: r.score,
        excerpt: r.text.substring(0, 150) + "...",
      })),
      context,
      usage: response.usage,
    };
  }

  getStats() {
    return {
      totalDocuments: this.documentIndex.size,
      totalChunks: this.store.size,
      documents: [...this.documentIndex.entries()].map(([source, info]) => ({
        source,
        chunks: info.chunkCount,
      })),
    };
  }

  save(filepath) {
    const data = {
      store: JSON.parse(this.store.serialize()),
      documentIndex: [...this.documentIndex.entries()],
    };
    writeFileSync(filepath, JSON.stringify(data), "utf-8");
  }

  static load(filepath) {
    const data = JSON.parse(readFileSync(filepath, "utf-8"));
    const kb = new KnowledgeBase();
    kb.store = VectorStore.deserialize(JSON.stringify(data.store));
    kb.documentIndex = new Map(data.documentIndex);
    return kb;
  }
}
