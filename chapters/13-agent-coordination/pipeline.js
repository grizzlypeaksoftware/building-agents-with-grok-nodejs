// Chapter 13 — Agent Communication and Coordination
// Pipeline + PipelineStage — sequential agent assembly line.

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export class PipelineStage {
  constructor({ name, systemPrompt, model = "grok-4-fast", tools = [] }) {
    this.name = name;
    this.systemPrompt = systemPrompt;
    this.model = model;
    this.tools = tools;
  }

  async execute(input) {
    const messages = [
      { role: "system", content: this.systemPrompt },
      { role: "user", content: typeof input === "string" ? input : JSON.stringify(input) },
    ];

    const params = { model: this.model, messages };
    if (this.tools.length > 0) {
      params.tools = this.tools;
    }

    const response = await client.chat.completions.create(params);
    return response.choices[0].message.content;
  }
}

export class Pipeline {
  constructor(stages = []) {
    this.stages = stages;
    this.results = [];
  }

  addStage(stage) {
    this.stages.push(stage);
    return this;
  }

  async execute(initialInput) {
    this.results = [];
    let currentInput = initialInput;

    for (const stage of this.stages) {
      console.log(`[Pipeline] Running stage: ${stage.name}`);
      const startTime = Date.now();

      try {
        const output = await stage.execute(currentInput);
        const elapsed = Date.now() - startTime;

        this.results.push({
          stage: stage.name,
          input: currentInput,
          output,
          elapsed,
          success: true,
        });

        console.log(`[Pipeline] ${stage.name} completed in ${elapsed}ms`);
        currentInput = output;
      } catch (error) {
        this.results.push({
          stage: stage.name,
          input: currentInput,
          error: error.message,
          success: false,
        });
        throw new Error(`Pipeline failed at stage "${stage.name}": ${error.message}`);
      }
    }

    return {
      finalOutput: currentInput,
      stages: this.results,
    };
  }
}
