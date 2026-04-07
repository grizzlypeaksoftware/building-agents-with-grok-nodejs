// Chapter 8 — Planning Agents
// task-planner.js — generates structured plans using JSON mode

import "dotenv/config";
import OpenAI from "openai";

export class TaskPlanner {
  constructor({
    apiKey = process.env.XAI_API_KEY,
    model = "grok-4",
    tools = [],
  } = {}) {
    this.client = new OpenAI({ apiKey, baseURL: "https://api.x.ai/v1" });
    this.model = model;
    this.tools = tools;
  }

  buildPlanningPrompt() {
    const toolDescriptions = this.tools
      .filter((t) => t.type === "function")
      .map((t) => `- ${t.function.name}: ${t.function.description}`)
      .join("\n");

    return `You are a planning agent. Given a task, create a step-by-step plan to accomplish it.

Available tools:
${toolDescriptions}
- grok: Use the LLM itself for reasoning, synthesis, or writing tasks (no external tool needed)

Rules for planning:
1. Break the task into concrete, actionable steps
2. Each step should use exactly one tool
3. Use "dependsOn" to indicate which steps must complete before a step can start
4. Steps with no dependencies can run in parallel
5. Keep plans between 3 and 10 steps — be thorough but not excessive
6. The final step should produce the deliverable the user asked for
7. For "input", write exactly what should be passed to the tool. For steps that depend on previous results, reference them as "result from step N"

Output your plan as a JSON object with this structure:
{
  "goal": "string describing the overall goal",
  "steps": [
    {
      "id": 1,
      "action": "description of what this step does",
      "tool": "tool_name",
      "input": "the input to pass to the tool",
      "dependsOn": [],
      "expectedOutput": "what this step should return"
    }
  ]
}`;
  }

  async createPlan(task) {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.buildPlanningPrompt() },
        { role: "user", content: task },
      ],
      response_format: { type: "json_object" },
    });

    const planText = response.choices[0].message.content;
    let plan;

    try {
      plan = JSON.parse(planText);
    } catch (err) {
      throw new Error(`Failed to parse plan: ${err.message}\nRaw output: ${planText}`);
    }

    if (!plan.goal || !Array.isArray(plan.steps) || plan.steps.length === 0) {
      throw new Error("Invalid plan: must have a goal and at least one step");
    }

    for (const step of plan.steps) {
      if (!step.id || !step.action || !step.tool || !step.input) {
        throw new Error(
          `Invalid step ${step.id}: missing required fields (id, action, tool, input)`
        );
      }
      step.dependsOn = step.dependsOn || [];
      step.status = "pending";
      step.result = null;
    }

    return plan;
  }

  async revisePlan(originalPlan, completedSteps, failedStep, error) {
    const context = {
      originalGoal: originalPlan.goal,
      completedSteps: completedSteps.map((s) => ({
        id: s.id,
        action: s.action,
        result:
          typeof s.result === "string"
            ? s.result.substring(0, 500)
            : JSON.stringify(s.result).substring(0, 500),
      })),
      failedStep: {
        id: failedStep.id,
        action: failedStep.action,
        tool: failedStep.tool,
        error,
      },
      remainingSteps: originalPlan.steps
        .filter((s) => s.status === "pending")
        .map((s) => ({ id: s.id, action: s.action })),
    };

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.buildPlanningPrompt() },
        {
          role: "user",
          content: `A plan is partially complete but a step failed. Revise the remaining steps to work around the failure.

Context:
${JSON.stringify(context, null, 2)}

Create a revised plan that:
1. Keeps the same overall goal
2. Does NOT repeat already-completed steps
3. Finds an alternative approach for the failed step, or skips it if possible
4. Adjusts remaining steps as needed
5. Numbers new steps starting from ${Math.max(...originalPlan.steps.map((s) => s.id)) + 1}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const revisedPlan = JSON.parse(response.choices[0].message.content);
    for (const step of revisedPlan.steps) {
      step.dependsOn = step.dependsOn || [];
      step.status = "pending";
      step.result = null;
    }

    return revisedPlan;
  }
}
