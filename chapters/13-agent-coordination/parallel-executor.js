// Chapter 13 — Agent Communication and Coordination
// ParallelExecutor — run independent agent tasks concurrently with optional merge.

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export class ParallelExecutor {
  constructor({ concurrencyLimit = 5, model = "grok-4-fast" } = {}) {
    this.concurrencyLimit = concurrencyLimit;
    this.model = model;
  }

  async executeAll(tasks) {
    const results = [];
    const batches = [];

    for (let i = 0; i < tasks.length; i += this.concurrencyLimit) {
      batches.push(tasks.slice(i, i + this.concurrencyLimit));
    }

    for (const batch of batches) {
      const batchPromises = batch.map(async (task) => {
        const startTime = Date.now();
        try {
          const response = await client.chat.completions.create({
            model: task.model || this.model,
            messages: [
              { role: "system", content: task.systemPrompt },
              { role: "user", content: task.input },
            ],
          });

          return {
            name: task.name,
            output: response.choices[0].message.content,
            tokens: response.usage,
            elapsed: Date.now() - startTime,
            success: true,
          };
        } catch (error) {
          return {
            name: task.name,
            error: error.message,
            elapsed: Date.now() - startTime,
            success: false,
          };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }

    return results;
  }

  async executeAndMerge(tasks, mergePrompt) {
    const results = await this.executeAll(tasks);

    const successful = results.filter((r) => r.success);
    const failed = results.filter((r) => !r.success);

    if (successful.length === 0) {
      throw new Error("All parallel tasks failed");
    }

    const mergeInput = successful
      .map((r) => `## ${r.name}\n\n${r.output}`)
      .join("\n\n---\n\n");

    const mergeResponse = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: mergePrompt },
        { role: "user", content: mergeInput },
      ],
    });

    return {
      merged: mergeResponse.choices[0].message.content,
      individual: results,
      failed,
    };
  }
}
