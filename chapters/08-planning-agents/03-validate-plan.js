// Chapter 8 — Planning Agents
// Listing: validatePlan + getExecutionGroups — sanity-check plans before execution
// Run: node chapters/08-planning-agents/03-validate-plan.js

export function validatePlan(plan, availableTools) {
  const errors = [];
  const stepIds = new Set(plan.steps.map((s) => s.id));
  const toolNames = new Set([
    ...availableTools.filter((t) => t.type === "function").map((t) => t.function.name),
    "grok",
  ]);

  for (const step of plan.steps) {
    if (!toolNames.has(step.tool)) {
      errors.push(`Step ${step.id}: unknown tool "${step.tool}"`);
    }

    for (const depId of step.dependsOn || []) {
      if (!stepIds.has(depId)) {
        errors.push(`Step ${step.id}: depends on non-existent step ${depId}`);
      }
      if (depId >= step.id) {
        errors.push(`Step ${step.id}: depends on later step ${depId} (circular dependency)`);
      }
    }

    if ((step.dependsOn || []).includes(step.id)) {
      errors.push(`Step ${step.id}: depends on itself`);
    }
  }

  if (stepIds.size !== plan.steps.length) {
    errors.push("Plan contains duplicate step IDs");
  }

  const visited = new Set();
  const visiting = new Set();

  function hasCycle(stepId) {
    if (visiting.has(stepId)) return true;
    if (visited.has(stepId)) return false;

    visiting.add(stepId);
    const step = plan.steps.find((s) => s.id === stepId);
    if (step) {
      for (const depId of step.dependsOn || []) {
        if (hasCycle(depId)) return true;
      }
    }
    visiting.delete(stepId);
    visited.add(stepId);
    return false;
  }

  for (const step of plan.steps) {
    if (hasCycle(step.id)) {
      errors.push("Plan contains circular dependencies");
      break;
    }
  }

  return { valid: errors.length === 0, errors };
}

export function getExecutionGroups(plan) {
  const groups = [];
  const completed = new Set();

  while (completed.size < plan.steps.length) {
    const group = plan.steps.filter(
      (step) =>
        !completed.has(step.id) &&
        step.dependsOn.every((depId) => completed.has(depId))
    );

    if (group.length === 0) break;

    groups.push(group.map((s) => s.id));
    group.forEach((s) => completed.add(s.id));
  }

  return groups;
}

// Demo: validate a sample plan
const samplePlan = {
  goal: "Demo plan",
  steps: [
    { id: 1, action: "Search solar", tool: "web_search", input: "solar", dependsOn: [] },
    { id: 2, action: "Search wind", tool: "web_search", input: "wind", dependsOn: [] },
    { id: 3, action: "Synthesize", tool: "grok", input: "result from step 1, result from step 2", dependsOn: [1, 2] },
    { id: 4, action: "Save", tool: "save_file", input: "result from step 3", dependsOn: [3] },
  ],
};

const tools = [
  { type: "function", function: { name: "web_search", description: "" } },
  { type: "function", function: { name: "save_file", description: "" } },
];

console.log("Validation:", validatePlan(samplePlan, tools));
console.log("Execution groups:", getExecutionGroups(samplePlan));
