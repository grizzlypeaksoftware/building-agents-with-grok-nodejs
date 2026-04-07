// Chapter 10 — Persistent Memory and RAG
// Shared embedding/similarity/chunking helpers used by the chapter listings.
// Uses OpenAI's text-embedding-3-small (Grok doesn't have an embeddings endpoint).

import "dotenv/config";
import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const grok = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export async function getEmbedding(text) {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return response.data[0].embedding;
}

export async function getEmbeddings(texts) {
  const batchSize = 100;
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: batch,
    });
    allEmbeddings.push(...response.data.map((d) => d.embedding));
  }

  return allEmbeddings;
}

export function cosineSimilarity(a, b) {
  if (a.length !== b.length) {
    throw new Error(`Vector dimension mismatch: ${a.length} vs ${b.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

export function chunkText(text, { chunkSize = 800, overlap = 100, separator = "\n\n" } = {}) {
  const sections = text.split(separator).filter((s) => s.trim().length > 0);

  const chunks = [];
  let currentChunk = "";

  for (const section of sections) {
    if (currentChunk.length + section.length > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());

      if (overlap > 0) {
        const words = currentChunk.split(/\s+/);
        const overlapWords = words.slice(-Math.ceil(overlap / 5));
        currentChunk = overlapWords.join(" ") + "\n\n" + section;
      } else {
        currentChunk = section;
      }
    } else {
      currentChunk += (currentChunk ? separator : "") + section;
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

export function chunkMarkdown(markdown) {
  const headerPattern = /^#{1,3}\s+.+$/gm;
  const headers = [...markdown.matchAll(headerPattern)];

  if (headers.length === 0) {
    return chunkText(markdown).map((t) => ({ text: t, header: null }));
  }

  const chunks = [];
  for (let i = 0; i < headers.length; i++) {
    const start = headers[i].index;
    const end = i + 1 < headers.length ? headers[i + 1].index : markdown.length;
    const section = markdown.substring(start, end).trim();

    if (section.length > 1500) {
      const subChunks = chunkText(section, { chunkSize: 800, overlap: 100 });
      const headerText = headers[i][0];
      for (const sub of subChunks) {
        chunks.push({ text: sub, header: headerText });
      }
    } else if (section.length > 50) {
      chunks.push({ text: section, header: headers[i][0] });
    }
  }

  return chunks;
}
