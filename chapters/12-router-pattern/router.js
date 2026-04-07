// Chapter 12 — The Router Pattern
// Router — classifies requests via Grok structured output and dispatches to a SpecialistAgent.

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export class Router {
  constructor({ specialists, model = "grok-4-fast" }) {
    this.specialists = new Map();
    this.model = model;

    for (const specialist of specialists) {
      this.specialists.set(specialist.name, specialist);
    }

    const specialistNames = specialists.map((s) => s.name);
    this.RoutingDecision = z.object({
      agent: z
        .enum(specialistNames)
        .describe("The specialist agent to handle this request"),
      reasoning: z.string().describe("Brief explanation of why this agent was chosen"),
      reformulatedRequest: z
        .string()
        .describe("The request reformulated for the specialist, adding any useful context"),
    });

    this.classificationPrompt = `You are a request router. Your job is to analyze incoming requests and route them to the most appropriate specialist agent.

Available specialists:
${specialists.map((s) => `- **${s.name}**: ${s.description}`).join("\n")}

Rules:
1. Choose the single best specialist for the request.
2. If a request involves multiple tasks, route to the agent for the PRIMARY task.
3. Reformulate the request to be clear and specific for the chosen specialist.
4. When in doubt between agents, choose the one whose core skill is most central to the request.`;
  }

  async route(request) {
    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.classificationPrompt },
        { role: "user", content: request },
      ],
      response_format: zodResponseFormat(this.RoutingDecision, "routing_decision"),
      temperature: 0.1,
    });

    return JSON.parse(response.choices[0].message.content);
  }

  async handle(request) {
    console.log(`\n[Router] Classifying request...`);
    const decision = await this.route(request);
    console.log(`[Router] → ${decision.agent}`);
    console.log(`[Router] Reasoning: ${decision.reasoning}`);

    const specialist = this.specialists.get(decision.agent);
    if (!specialist) {
      return {
        error: `No specialist found for "${decision.agent}"`,
        decision,
      };
    }

    console.log(`\n[${specialist.name}] Processing...`);
    const result = await specialist.process(decision.reformulatedRequest);

    return { decision, result };
  }

  getSpecialists() {
    return [...this.specialists.values()].map((s) => ({
      name: s.name,
      description: s.description,
      toolCount: s.tools.length,
    }));
  }
}
