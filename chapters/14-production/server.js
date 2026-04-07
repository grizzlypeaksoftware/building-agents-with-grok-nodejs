// Chapter 14 — Going to Production
// Listing: server.js — full production agent server with security, rate limiting,
// budgets, structured logging, and cost tracking.
// Run: node chapters/14-production/server.js

import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import { CostTracker } from "./src/cost-tracker.js";
import { RateLimiter } from "./src/rate-limiter.js";
import { AgentLogger } from "./src/agent-logger.js";
import { SecurityFilter } from "./src/security.js";
import { ResearchSystem } from "../13-agent-coordination/research-system.js";

const app = express();
app.use(express.json({ limit: "10kb" }));

const costTracker = new CostTracker();
const rateLimiter = new RateLimiter({
  maxTokensPerMinute: 100000,
  maxRequestsPerMinute: 30,
});
const logger = new AgentLogger({ service: "agent-server" });
const security = new SecurityFilter({ maxInputLength: 5000 });

app.use((req, res, next) => {
  req.taskId = crypto.randomUUID();
  req.startTime = Date.now();
  logger.info("http-request", {
    taskId: req.taskId,
    method: req.method,
    path: req.path,
  });
  next();
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/agent", async (req, res) => {
  const { message, userId = "anonymous" } = req.body;
  const taskId = req.taskId;
  const requestLogger = logger.child({ taskId, userId });

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "message is required and must be a string" });
  }

  const securityCheck = security.checkInput(message);
  if (!securityCheck.safe) {
    requestLogger.warn("security-blocked", { issues: securityCheck.issues });
    return res.status(400).json({ error: "Invalid input" });
  }

  const rateCheck = rateLimiter.check(userId);
  if (!rateCheck.allowed) {
    requestLogger.warn("rate-limited", rateCheck);
    return res.status(429).json({
      error: "Rate limit exceeded",
      retryAfter: rateCheck.retryAfter,
    });
  }

  const budget = costTracker.getUserBudget(userId, 1.0);
  if (budget.exceeded) {
    requestLogger.warn("budget-exceeded", budget);
    return res.status(402).json({
      error: "Daily budget exceeded",
      spent: budget.spent,
      limit: budget.limit,
    });
  }

  const sanitized = security.sanitize(message);

  try {
    requestLogger.info("processing-start", { inputLength: sanitized.length });

    const system = new ResearchSystem();
    const result = await system.run(sanitized);

    const elapsed = Date.now() - req.startTime;

    costTracker.record({
      taskId,
      userId,
      agent: "research-system",
      tokens: result.totalTokens,
      elapsed,
    });
    rateLimiter.consume(userId, result.totalTokens.total_tokens);

    requestLogger.info("processing-complete", {
      elapsed,
      tokens: result.totalTokens.total_tokens,
      reviewScore: result.review.overall_score,
    });

    res.json({
      taskId,
      report: result.report,
      review: {
        score: result.review.overall_score,
        approved: result.review.approved,
      },
      usage: {
        totalTokens: result.totalTokens.total_tokens,
        elapsed,
      },
    });
  } catch (error) {
    requestLogger.error("processing-failed", {
      error: error.message,
      elapsed: Date.now() - req.startTime,
    });

    res.status(500).json({ error: "Processing failed", taskId });
  }
});

app.get("/api/costs", (req, res) => {
  const since = req.query.since
    ? new Date(req.query.since)
    : new Date(Date.now() - 86400000);
  res.json(costTracker.getReport({ since }));
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, req, res, next) => {
  logger.error("unhandled-error", { error: err.message, stack: err.stack });
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info("server-started", { port: PORT });
});
