// Chapter 8 — Planning Agents
// planning-agent.js — orchestrates plan, execute, replan-on-failure

import { TaskPlanner } from "./task-planner.js";
import { TaskExecutor } from "./task-executor.js";

export class PlanningAgent {
  constructor({
    apiKey = process.env.XAI_API_KEY,
    model = "grok-4",
    tools = [],
    toolHandlers = {},
    maxReplans = 2,
    verbose = false,
  } = {}) {
    this.planner = new TaskPlanner({ apiKey, model, tools });
    this.model = model;
    this.tools = tools;
    this.toolHandlers = toolHandlers;
    this.maxReplans = maxReplans;
    this.verbose = verbose;
    this.apiKey = apiKey;
  }

  log(message) {
    if (this.verbose) console.log(message);
  }

  async run(task) {
    this.log("\n=== Planning Phase ===");
    let plan = await this.planner.createPlan(task);
    this.log(`Goal: ${plan.goal}`);
    this.log(`Steps: ${plan.steps.length}`);
    plan.steps.forEach((s) => {
      this.log(`  ${s.id}. [${s.tool}] ${s.action}`);
    });

    let replans = 0;
    let allResults = new Map();

    while (replans <= this.maxReplans) {
      this.log(`\n=== Execution Phase${replans > 0 ? ` (replan ${replans})` : ""} ===`);

      const executor = new TaskExecutor({
        apiKey: this.apiKey,
        model: this.model,
        toolHandlers: this.toolHandlers,
        onStepStart: (step) => this.log(`  Starting step ${step.id}: ${step.action}`),
        onStepComplete: (step) => {
          const preview =
            typeof step.result === "string"
              ? step.result.substring(0, 100)
              : JSON.stringify(step.result).substring(0, 100);
          this.log(`  Completed step ${step.id}: ${preview}...`);
        },
        onStepFailed: (step, err) => this.log(`  FAILED step ${step.id}: ${err.message}`),
      });

      for (const [id, result] of allResults) {
        executor.stepResults.set(id, result);
      }

      const execution = await executor.executePlan(plan);

      for (const [id, result] of Object.entries(execution.stepResults)) {
        allResults.set(parseInt(id), result);
      }

      if (execution.complete) {
        this.log("\n=== Plan Complete ===");
        const lastStep = plan.steps[plan.steps.length - 1];
        return {
          success: true,
          result: lastStep.result,
          plan,
          allResults: Object.fromEntries(allResults),
          replans,
        };
      }

      if (replans >= this.maxReplans) {
        this.log("\n=== Max replans reached ===");
        return {
          success: false,
          error: `Plan failed after ${replans} replans. Last failure: ${execution.failedStep?.error}`,
          plan,
          allResults: Object.fromEntries(allResults),
          replans,
        };
      }

      this.log(`\n=== Replanning (attempt ${replans + 1}) ===`);
      const completedSteps = plan.steps.filter((s) => s.status === "complete");
      plan = await this.planner.revisePlan(
        plan,
        completedSteps,
        execution.failedStep,
        execution.failedStep?.error
      );
      this.log(`Revised plan: ${plan.steps.length} new steps`);
      plan.steps.forEach((s) => {
        this.log(`  ${s.id}. [${s.tool}] ${s.action}`);
      });

      replans++;
    }
  }
}
