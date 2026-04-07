// Chapter 14 — Going to Production
// Listing: async job pattern — enqueue, return task ID, poll for status
// Run: node chapters/14-production/async-server.js

import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import { ResearchSystem } from "../13-agent-coordination/research-system.js";

const app = express();
app.use(express.json());

// Replace with Redis / BullMQ for production
const jobs = new Map();

app.post("/api/agent/async", (req, res) => {
  const taskId = crypto.randomUUID();
  jobs.set(taskId, { status: "queued", input: req.body.message });

  processJob(taskId).catch((err) => {
    jobs.set(taskId, { status: "failed", error: err.message });
  });

  res.json({ taskId, status: "queued" });
});

app.get("/api/agent/status/:taskId", (req, res) => {
  const job = jobs.get(req.params.taskId);
  if (!job) return res.status(404).json({ error: "Task not found" });
  res.json(job);
});

async function processJob(taskId) {
  const job = jobs.get(taskId);
  jobs.set(taskId, { ...job, status: "processing" });

  const system = new ResearchSystem();
  const result = await system.run(job.input);

  jobs.set(taskId, {
    status: "complete",
    report: result.report,
    tokens: result.totalTokens.total_tokens,
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Async agent server running on port ${PORT}`);
});
