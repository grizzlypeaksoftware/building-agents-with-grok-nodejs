# Chapter 8 — Planning Agents

Plan-then-execute agents. A `TaskPlanner` generates a structured plan as JSON; a `TaskExecutor` runs steps with parallel execution and dependency resolution; a `PlanningAgent` orchestrates the cycle and replans when steps fail.

## Files

| # | File | What it shows |
|---|---|---|
| – | [task-planner.js](task-planner.js) | `TaskPlanner` — generates and revises plans via JSON mode |
| – | [task-executor.js](task-executor.js) | `TaskExecutor` — parallel, dependency-aware step runner |
| – | [planning-agent.js](planning-agent.js) | `PlanningAgent` — plan → execute → replan loop |
| 1 | [01-research-planner-demo.js](01-research-planner-demo.js) | Full research-and-write demo with parallel searches |
| 2 | [02-replan-on-failure.js](02-replan-on-failure.js) | Force a battery search to fail and watch the agent replan |
| 3 | [03-validate-plan.js](03-validate-plan.js) | `validatePlan` + `getExecutionGroups` helpers |

## Run them

```bash
node chapters/08-planning-agents/01-research-planner-demo.js
node chapters/08-planning-agents/02-replan-on-failure.js
node chapters/08-planning-agents/03-validate-plan.js
```

## Try this (from the book)

Add a `dryRun` mode that generates the plan without executing it, plus a `reviewPlan(plan)` method that asks Grok to critique it. Test with: *"Compare the tech ecosystems of Austin, Seattle, and Raleigh and recommend which is best for a new AI startup. Save the analysis to a file."*
