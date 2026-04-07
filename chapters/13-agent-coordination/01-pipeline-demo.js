// Chapter 13 — Agent Communication and Coordination
// Listing: three-stage pipeline (research → analysis → writing)
// Run: node chapters/13-agent-coordination/01-pipeline-demo.js

import { Pipeline, PipelineStage } from "./pipeline.js";

const researchStage = new PipelineStage({
  name: "research",
  systemPrompt: `You are a research agent. Given a topic, identify the 5 most important facts, trends, or developments. Return them as a numbered list with brief explanations.`,
});

const analysisStage = new PipelineStage({
  name: "analysis",
  systemPrompt: `You are an analysis agent. Given a list of research findings, identify the key themes, contradictions, and implications. Produce a structured analysis with sections for Themes, Contradictions, and Implications.`,
});

const writingStage = new PipelineStage({
  name: "writing",
  systemPrompt: `You are a writing agent. Given an analysis, produce a clear, well-structured summary report. Use headers, concise paragraphs, and a professional tone. The report should be 500-800 words.`,
});

const pipeline = new Pipeline([researchStage, analysisStage, writingStage]);

const result = await pipeline.execute("The current state of quantum computing");
console.log("\n=== Final Output ===\n");
console.log(result.finalOutput);
