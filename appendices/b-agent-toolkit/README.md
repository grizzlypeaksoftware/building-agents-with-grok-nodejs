# Appendix B — The Complete Agent Toolkit

A single import surface that re-exports every reusable class built across the book. Use this when you start a new project so you can pull in only what you need without hunting through chapter folders.

## Usage

```js
import {
  GrokClient,
  ToolRunner,
  ReActAgent,
  ConversationMemory,
  KnowledgeBase,
  StateMachine,
  Router,
  Pipeline,
  Blackboard,
  CostTracker,
  RateLimiter,
  AgentLogger,
  SecurityFilter,
  FailoverClient,
} from "./appendices/b-agent-toolkit/index.js";
```

See [example.js](example.js) for a small end-to-end demo using `GrokClient`, `PromptTemplate`, and `ConversationMemory`.

## What's exported

| Symbol | Chapter | Source |
|---|---|---|
| `GrokClient` | 2 | [shared/grok-client.js](../../shared/grok-client.js) |
| `PromptTemplate`, `createMessages` | 4 | [shared/prompt-template.js](../../shared/prompt-template.js) |
| `ToolRunner` | 5 | [shared/tool-runner.js](../../shared/tool-runner.js) |
| `ReActAgent` | 7 | [shared/react-agent.js](../../shared/react-agent.js) |
| `TaskPlanner`, `TaskExecutor`, `PlanningAgent` | 8 | [chapters/08-planning-agents/](../../chapters/08-planning-agents/) |
| `ConversationMemory` | 9 | [shared/conversation-memory.js](../../shared/conversation-memory.js) |
| `VectorStore`, `KnowledgeBase`, embedding helpers | 10 | [chapters/10-persistent-memory-rag/](../../chapters/10-persistent-memory-rag/) |
| `StateMachine` | 11 | [shared/state-machine.js](../../shared/state-machine.js) |
| `SpecialistAgent`, `Router` | 12 | [chapters/12-router-pattern/](../../chapters/12-router-pattern/) |
| `AgentMessage`, `MessageBus`, `Blackboard`, `Pipeline`, `ParallelExecutor`, `JudgeAgent`, `ResearchSystem` and friends | 13 | [chapters/13-agent-coordination/](../../chapters/13-agent-coordination/) |
| `CostTracker`, `RateLimiter`, `AgentLogger`, `SecurityFilter`, `ToolPermissions`, `FailoverClient` | 14 | [chapters/14-production/src/](../../chapters/14-production/src/) |

## Run the example

```bash
node appendices/b-agent-toolkit/example.js
```
