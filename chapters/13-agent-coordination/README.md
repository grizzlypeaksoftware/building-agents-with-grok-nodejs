# Chapter 13 — Agent Communication and Coordination

The infrastructure that turns isolated specialists into a coordinated team: messages, a shared blackboard, sequential pipelines, parallel execution, conflict resolution, and a complete multi-agent research system.

## Files

| # | File | What it shows |
|---|---|---|
| – | [agent-message.js](agent-message.js) | `AgentMessage` envelope (`request`, `response`, `broadcast`) |
| – | [message-bus.js](message-bus.js) | `MessageBus` — registration + history + broadcast |
| – | [blackboard.js](blackboard.js) | Shared key/value workspace with change log and subscriptions |
| – | [pipeline.js](pipeline.js) | `Pipeline` + `PipelineStage` |
| – | [parallel-executor.js](parallel-executor.js) | `ParallelExecutor` with `executeAll` and `executeAndMerge` |
| – | [judge-agent.js](judge-agent.js) | `JudgeAgent` for resolving conflicting perspectives |
| – | [research-system.js](research-system.js) | `ResearchSystem` orchestrating four agents over a blackboard |
| 1 | [01-pipeline-demo.js](01-pipeline-demo.js) | Three-stage pipeline (research → analysis → writing) |
| 2 | [02-parallel-merge.js](02-parallel-merge.js) | Three analysts in parallel + senior-analyst merge |
| 3 | [03-judge-demo.js](03-judge-demo.js) | `JudgeAgent` resolving a market vs. competitor disagreement |
| 4 | [04-research-system.js](04-research-system.js) | Full Research → Analysis → Writing → Review system with revisions |

## Run them

```bash
node chapters/13-agent-coordination/01-pipeline-demo.js
node chapters/13-agent-coordination/02-parallel-merge.js
node chapters/13-agent-coordination/03-judge-demo.js
node chapters/13-agent-coordination/04-research-system.js
```

## Try this (from the book)

Add a fact-checking agent that runs after analysis. It reads the analysis from the blackboard, identifies verifiable claims, and writes results to `fact_check`. Update the `WritingAgent` system prompt to mention any unverified claims in the report.
