# Chapter 10 — Persistent Memory and RAG

Embeddings, semantic search, document Q&A, and memory that survives sessions.

> **OpenAI key required.** Grok doesn't currently expose an embedding endpoint. The chapter uses OpenAI's `text-embedding-3-small` for embeddings and Grok for chat — set `OPENAI_API_KEY` in `.env` (see `.env.example`).

## Files

| # | File | What it shows |
|---|---|---|
| – | [embeddings.js](embeddings.js) | Shared helpers: `getEmbedding`, `getEmbeddings`, `cosineSimilarity`, `chunkText`, `chunkMarkdown` |
| – | [vector-store.js](vector-store.js) | In-memory `VectorStore` |
| – | [knowledge-base.js](knowledge-base.js) | `KnowledgeBase` — chunk → embed → search → answer |
| 1 | [01-embeddings-demo.js](01-embeddings-demo.js) | Generate embeddings, measure cosine similarity |
| 2 | [02-vector-store-demo.js](02-vector-store-demo.js) | Add three docs, search semantically |
| 3 | [03-doc-qa-agent.js](03-doc-qa-agent.js) | Interactive Q&A REPL over a directory of markdown files |
| 4 | [04-persistent-agent.js](04-persistent-agent.js) | `PersistentAgent` that remembers facts across sessions |
| 5 | [05-sqlite-vector-store.js](05-sqlite-vector-store.js) | `SQLiteVectorStore` for tens of thousands of chunks |
| 6 | [06-rerank.js](06-rerank.js) | Rerank initial vector results with Grok |

## Run them

```bash
node chapters/10-persistent-memory-rag/01-embeddings-demo.js
node chapters/10-persistent-memory-rag/02-vector-store-demo.js
node chapters/10-persistent-memory-rag/03-doc-qa-agent.js ./some/docs
node chapters/10-persistent-memory-rag/04-persistent-agent.js
node chapters/10-persistent-memory-rag/05-sqlite-vector-store.js
node chapters/10-persistent-memory-rag/06-rerank.js
```

## Try this (from the book)

Add an `updateFile()` method to `KnowledgeBase` that re-chunks/re-embeds only changed files (track mtime in metadata).
