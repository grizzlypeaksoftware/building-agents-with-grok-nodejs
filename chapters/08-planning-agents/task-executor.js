// Chapter 8 — Planning Agents
// task-executor.js — runs plans with parallel execution and dependency resolution

import "dotenv/config";
import OpenAI from "openai";

export class TaskExecutor {
  constructor({
    apiKey = process.env.XAI_API_KEY,
    model = "grok-4",
    toolHandlers = {},
    onStepStart = null,
    onStepComplete = null,
    onStepFailed = null,
  } = {}) {
    this.client = new OpenAI({ apiKey, baseURL: "https://api.x.ai/v1" });
    this.model = model;
    this.toolHandlers = toolHandlers;
    this.onStepStart = onStepStart;
    this.onStepComplete = onStepComplete;
    this.onStepFailed = onStepFailed;
    this.stepResults = new Map();
  }

  resolveInput(input) {
    return input.replace(/result from step (\d+)/gi, (match, stepId) => {
      const result = this.stepResults.get(parseInt(stepId));
      if (result === undefined) return match;
      return typeof result === "string" ? result : JSON.stringify(result);
    });
  }

  canExecute(step, plan) {
    if (step.status !== "pending") return false;
    return step.dependsOn.every((depId) => {
      const dep = plan.steps.find((s) => s.id === depId);
      return dep && dep.status === "complete";
    });
  }

  async executeStep(step, plan) {
    if (this.onStepStart) {
      this.onStepStart(step);
    }

    const resolvedInput = this.resolveInput(step.input);

    try {
      let result;

      if (step.tool === "grok") {
        result = await this.executeGrokStep(step, resolvedInput);
      } else {
        const handler = this.toolHandlers[step.tool];
        if (!handler) {
          throw new Error(`No handler registered for tool "${step.tool}"`);
        }
        result = await Promise.resolve(handler(resolvedInput, step, this.stepResults));
      }

      step.status = "complete";
      step.result = result;
      this.stepResults.set(step.id, result);

      if (this.onStepComplete) {
        this.onStepComplete(step);
      }

      return { success: true, result };
    } catch (err) {
      step.status = "failed";
      step.error = err.message;

      if (this.onStepFailed) {
        this.onStepFailed(step, err);
      }

      return { success: false, error: err.message };
    }
  }

  async executeGrokStep(step, resolvedInput) {
    const contextParts = [];
    for (const depId of step.dependsOn) {
      const result = this.stepResults.get(depId);
      if (result) {
        const text = typeof result === "string" ? result : JSON.stringify(result);
        contextParts.push(`Result from step ${depId}:\n${text}`);
      }
    }

    const context =
      contextParts.length > 0
        ? `\n\nContext from previous steps:\n${contextParts.join("\n\n")}`
        : "";

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "system",
          content:
            "You are a task execution agent. Complete the given task step using the provided context. Be thorough and produce high-quality output.",
        },
        {
          role: "user",
          content: `Task: ${step.action}\n\nInput: ${resolvedInput}${context}`,
        },
      ],
    });

    return response.choices[0].message.content;
  }

  async executePlan(plan) {
    const maxCycles = plan.steps.length * 2;
    let cycles = 0;

    while (cycles < maxCycles) {
      cycles++;

      const readySteps = plan.steps.filter((s) => this.canExecute(s, plan));

      if (readySteps.length === 0) {
        const pending = plan.steps.filter((s) => s.status === "pending");
        if (pending.length === 0) break;

        const failedDeps = pending.filter((s) =>
          s.dependsOn.some((depId) => {
            const dep = plan.steps.find((d) => d.id === depId);
            return dep && dep.status === "failed";
          })
        );

        if (failedDeps.length > 0) {
          for (const step of failedDeps) {
            step.status = "failed";
            step.error = "Blocked by failed dependency";
          }
          continue;
        }

        break;
      }

      const results = await Promise.all(
        readySteps.map((step) => this.executeStep(step, plan))
      );

      const failures = results.filter((r) => !r.success);
      if (failures.length > 0) {
        const failedStep = readySteps.find((s) => s.status === "failed");
        return {
          complete: false,
          plan,
          failedStep,
          stepResults: Object.fromEntries(this.stepResults),
        };
      }
    }

    return {
      complete: plan.steps.every((s) => s.status === "complete"),
      plan,
      stepResults: Object.fromEntries(this.stepResults),
    };
  }
}
