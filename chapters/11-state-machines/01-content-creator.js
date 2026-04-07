// Chapter 11 — Agent State Machines
// Listing: Content creation agent — RESEARCH → OUTLINE → DRAFT → REVIEW → REVISE → FINALIZE → DONE
// Run: node chapters/11-state-machines/01-content-creator.js

import "dotenv/config";
import OpenAI from "openai";
import { StateMachine } from "../../shared/state-machine.js";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function askGrok(systemPrompt, userPrompt, options = {}) {
  const response = await client.chat.completions.create({
    model: options.model || "grok-4",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: options.temperature || 0.7,
    max_tokens: options.maxTokens || 2000,
  });
  return response.choices[0].message.content;
}

function buildContentAgent(topic) {
  const machine = new StateMachine({
    name: "content-creator",
    initialState: "RESEARCH",
    context: {
      topic,
      research: null,
      outline: null,
      draft: null,
      review: null,
      revisionCount: 0,
      maxRevisions: 3,
      qualityThreshold: 0.7,
      finalContent: null,
    },
  });

  machine.addState("RESEARCH", {
    onEnter: async (ctx) => {
      console.log(`\n[RESEARCH] Gathering information on: ${ctx.topic}`);
      ctx.research = await askGrok(
        "You are a research assistant. Provide comprehensive, factual research on the given topic. Include key facts, statistics, expert opinions, and different perspectives. Organize by subtopic.",
        `Research this topic thoroughly: ${ctx.topic}`,
        { maxTokens: 3000 }
      );
      console.log(`[RESEARCH] Completed. Research length: ${ctx.research.length} chars`);
    },
  });

  machine.addState("OUTLINE", {
    onEnter: async (ctx) => {
      console.log("\n[OUTLINE] Creating content structure...");
      ctx.outline = await askGrok(
        "You are a content strategist. Create a detailed outline for an article based on the provided research. Include section headers, key points for each section, and a logical flow.",
        `Create an article outline based on this research:\n\n${ctx.research}`,
        { maxTokens: 1500 }
      );
      console.log(`[OUTLINE] Created. Sections identified.`);
    },
  });

  machine.addState("DRAFT", {
    onEnter: async (ctx) => {
      console.log("\n[DRAFT] Writing content...");
      const revisionNote = ctx.review
        ? `\n\nPrevious review feedback to address:\n${ctx.review.feedback}`
        : "";
      ctx.draft = await askGrok(
        "You are an expert writer. Write a complete, polished article based on the outline and research provided. Use clear, direct prose. Include specific examples and data points from the research.",
        `Write a complete article.\n\nOutline:\n${ctx.outline}\n\nResearch:\n${ctx.research}${revisionNote}`,
        { maxTokens: 4000, temperature: 0.8 }
      );
      console.log(`[DRAFT] Written. Length: ${ctx.draft.length} chars`);
    },
  });

  machine.addState("REVIEW", {
    onEnter: async (ctx) => {
      console.log("\n[REVIEW] Evaluating content quality...");
      const reviewResponse = await askGrok(
        `You are a strict content editor. Evaluate the article on these criteria:
1. Accuracy 2. Completeness 3. Clarity 4. Structure

Provide a quality score from 0.0 to 1.0 and specific feedback.
Respond in this exact JSON format:
{"score": 0.X, "feedback": "specific feedback here", "issues": ["issue 1", "issue 2"]}`,
        `Review this article:\n\n${ctx.draft}`,
        { temperature: 0.2 }
      );

      try {
        const cleaned = reviewResponse.replace(/```json\n?|\n?```/g, "").trim();
        ctx.review = JSON.parse(cleaned);
      } catch {
        ctx.review = {
          score: 0.5,
          feedback: reviewResponse,
          issues: ["Could not parse structured review"],
        };
      }

      console.log(`[REVIEW] Score: ${ctx.review.score} (threshold: ${ctx.qualityThreshold})`);
    },
  });

  machine.addState("REVISE", {
    onEnter: async (ctx) => {
      ctx.revisionCount++;
      console.log(`\n[REVISE] Revision ${ctx.revisionCount}/${ctx.maxRevisions}`);
    },
  });

  machine.addState("FINALIZE", {
    onEnter: async (ctx) => {
      console.log("\n[FINALIZE] Polishing final content...");
      ctx.finalContent = await askGrok(
        "You are a copy editor. Make final polishing passes. Return the complete, polished article.",
        `Polish this article for publication:\n\n${ctx.draft}`,
        { maxTokens: 4000, temperature: 0.3 }
      );
      console.log(`[FINALIZE] Complete. Final length: ${ctx.finalContent.length} chars`);
    },
  });

  machine.addState("DONE", {
    onEnter: async (ctx) => {
      console.log("\n[DONE] Content creation complete.");
      console.log(`  Revisions: ${ctx.revisionCount}`);
      console.log(`  Final quality score: ${ctx.review?.score}`);
    },
  });

  machine.addTransition({ from: "RESEARCH", to: "OUTLINE", event: "NEXT" });
  machine.addTransition({ from: "OUTLINE", to: "DRAFT", event: "NEXT" });
  machine.addTransition({ from: "DRAFT", to: "REVIEW", event: "NEXT" });

  machine.addTransition({
    from: "REVIEW",
    to: "FINALIZE",
    event: "NEXT",
    guard: async (ctx) => ctx.review.score >= ctx.qualityThreshold,
  });

  machine.addTransition({
    from: "REVIEW",
    to: "REVISE",
    event: "NEXT",
    guard: async (ctx) =>
      ctx.review.score < ctx.qualityThreshold && ctx.revisionCount < ctx.maxRevisions,
  });

  machine.addTransition({
    from: "REVIEW",
    to: "FINALIZE",
    event: "NEXT",
    guard: async (ctx) =>
      ctx.review.score < ctx.qualityThreshold && ctx.revisionCount >= ctx.maxRevisions,
  });

  machine.addTransition({ from: "REVISE", to: "DRAFT", event: "NEXT" });
  machine.addTransition({ from: "FINALIZE", to: "DONE", event: "NEXT" });

  return machine;
}

async function createContent(topic) {
  const agent = buildContentAgent(topic);

  agent.on("stateChange", ({ from, to, event }) => {
    console.log(`  Transition: ${from || "START"} → ${to} [${event}]`);
  });

  await agent.start();

  const terminalStates = ["DONE"];
  let iterations = 0;
  const maxIterations = 20;

  while (!terminalStates.includes(agent.getState()) && iterations < maxIterations) {
    iterations++;
    const moved = await agent.send("NEXT");
    if (!moved) {
      console.error("State machine stuck — no valid transition.");
      break;
    }
  }

  return {
    content: agent.context.finalContent || agent.context.draft,
    review: agent.context.review,
    history: agent.getHistory(),
    revisions: agent.context.revisionCount,
  };
}

const result = await createContent(
  "The impact of remote work on software engineering productivity"
);
console.log("\n=== FINAL CONTENT ===\n");
console.log(result.content);
