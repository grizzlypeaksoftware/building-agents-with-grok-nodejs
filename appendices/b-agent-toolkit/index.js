// Appendix B — The Complete Agent Toolkit
//
// One import surface for every reusable class built across the book.
// Each export points to the canonical implementation in either
// shared/ or chapters/<n>-*. Use this when starting a new project:
//
//   import {
//     GrokClient, ToolRunner, ReActAgent,
//     ConversationMemory, KnowledgeBase, StateMachine,
//     Router, Pipeline, Blackboard,
//     CostTracker, RateLimiter, AgentLogger, SecurityFilter, FailoverClient,
//   } from "../../appendices/b-agent-toolkit/index.js";

// --- Foundations ---
export { GrokClient } from "../../shared/grok-client.js";
export { PromptTemplate, createMessages } from "../../shared/prompt-template.js";

// --- Tool-using agents ---
export { ToolRunner } from "../../shared/tool-runner.js";
export { ReActAgent } from "../../shared/react-agent.js";

// --- Memory and state ---
export {
  ConversationMemory,
  estimateTokens,
  estimateMessageTokens,
} from "../../shared/conversation-memory.js";
export { StateMachine } from "../../shared/state-machine.js";

// --- RAG (Chapter 10) ---
export { VectorStore } from "../../chapters/10-persistent-memory-rag/vector-store.js";
export { KnowledgeBase } from "../../chapters/10-persistent-memory-rag/knowledge-base.js";
export {
  getEmbedding,
  getEmbeddings,
  cosineSimilarity,
  chunkText,
  chunkMarkdown,
} from "../../chapters/10-persistent-memory-rag/embeddings.js";

// --- Planning (Chapter 8) ---
export { TaskPlanner } from "../../chapters/08-planning-agents/task-planner.js";
export { TaskExecutor } from "../../chapters/08-planning-agents/task-executor.js";
export { PlanningAgent } from "../../chapters/08-planning-agents/planning-agent.js";

// --- Multi-agent (Chapters 12, 13) ---
export { SpecialistAgent } from "../../chapters/12-router-pattern/specialist-agent.js";
export { Router } from "../../chapters/12-router-pattern/router.js";
export { AgentMessage } from "../../chapters/13-agent-coordination/agent-message.js";
export { MessageBus } from "../../chapters/13-agent-coordination/message-bus.js";
export { Blackboard } from "../../chapters/13-agent-coordination/blackboard.js";
export { Pipeline, PipelineStage } from "../../chapters/13-agent-coordination/pipeline.js";
export { ParallelExecutor } from "../../chapters/13-agent-coordination/parallel-executor.js";
export { JudgeAgent } from "../../chapters/13-agent-coordination/judge-agent.js";
export {
  ResearchSystem,
  ResearchAgent,
  AnalysisAgent,
  WritingAgent,
  ReviewAgent,
} from "../../chapters/13-agent-coordination/research-system.js";

// --- Production wrapper (Chapter 14) ---
export { CostTracker, PRICING } from "../../chapters/14-production/src/cost-tracker.js";
export { RateLimiter } from "../../chapters/14-production/src/rate-limiter.js";
export { AgentLogger } from "../../chapters/14-production/src/agent-logger.js";
export {
  SecurityFilter,
  ToolPermissions,
  INJECTION_PATTERNS,
} from "../../chapters/14-production/src/security.js";
export { FailoverClient } from "../../chapters/14-production/src/failover-client.js";
