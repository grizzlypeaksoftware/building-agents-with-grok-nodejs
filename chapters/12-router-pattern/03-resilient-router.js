// Chapter 12 — The Router Pattern
// Listing: ResilientRouter — retries + fallback agent + CachedRouter keyword shortcuts
// Run: node chapters/12-router-pattern/03-resilient-router.js

import { Router } from "./router.js";
import { SpecialistAgent } from "./specialist-agent.js";
import { researchAgent, writingAgent, codingAgent } from "./specialists.js";

class ResilientRouter extends Router {
  constructor({ specialists, fallbackAgent = null, model = "grok-4-fast" }) {
    super({ specialists, model });
    this.fallbackAgent = fallbackAgent;
  }

  async handle(request, maxRetries = 1) {
    let lastError = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const decision = await this.route(request);
        const specialist = this.specialists.get(decision.agent);

        if (!specialist) {
          console.warn(`[Router] Unknown agent: ${decision.agent}`);
          if (this.fallbackAgent) {
            console.log(`[Router] Using fallback agent.`);
            const result = await this.fallbackAgent.process(request);
            return { decision, result, fallback: true };
          }
          continue;
        }

        const result = await specialist.process(decision.reformulatedRequest);

        if (!result.response || result.response.trim().length < 10) {
          throw new Error("Specialist returned an empty or trivial response");
        }

        return { decision, result, fallback: false };
      } catch (error) {
        lastError = error;
        console.error(`[Router] Attempt ${attempt + 1} failed: ${error.message}`);

        if (attempt < maxRetries) {
          console.log("[Router] Retrying with re-classification...");
        }
      }
    }

    if (this.fallbackAgent) {
      console.log("[Router] All attempts failed. Using fallback agent.");
      const result = await this.fallbackAgent.process(request);
      return { decision: null, result, fallback: true };
    }

    throw lastError;
  }
}

class CachedRouter extends ResilientRouter {
  constructor(options) {
    super(options);
    this.keywordRoutes = new Map();
  }

  addKeywordRoute(keywords, agentName) {
    for (const keyword of keywords) {
      this.keywordRoutes.set(keyword.toLowerCase(), agentName);
    }
  }

  async route(request) {
    const lower = request.toLowerCase();
    for (const [keyword, agentName] of this.keywordRoutes) {
      if (lower.includes(keyword)) {
        return {
          agent: agentName,
          reasoning: `Keyword match: "${keyword}"`,
          reformulatedRequest: request,
        };
      }
    }

    return super.route(request);
  }
}

const fallbackAgent = new SpecialistAgent({
  name: "General Agent",
  description: "Handles any request that doesn't fit a specialist",
  systemPrompt: "You are a helpful general-purpose assistant. Do your best to help with whatever the user needs.",
  tools: [],
});

const router = new CachedRouter({
  specialists: [researchAgent, writingAgent, codingAgent],
  fallbackAgent,
});

router.addKeywordRoute(
  ["write a function", "debug this", "code for", "implement", "refactor"],
  "Coding Agent"
);
router.addKeywordRoute(
  ["research", "what is the latest", "find information"],
  "Research Agent"
);

const result = await router.handle("Write a function to compute the Fibonacci sequence in Node.js");
console.log("\nResult:", result.result.response);
