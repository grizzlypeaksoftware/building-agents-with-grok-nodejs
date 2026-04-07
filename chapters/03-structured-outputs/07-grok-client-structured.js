// Chapter 3 — Structured Outputs and JSON Mode
// Listing: Using GrokClient.chatStructured() — added to the class in this chapter.
// Run: node chapters/03-structured-outputs/07-grok-client-structured.js

import { GrokClient } from "../../shared/grok-client.js";
import { z } from "zod";

const grok = new GrokClient();

const TaskPriority = z.object({
  task: z.string(),
  priority: z.enum(["critical", "high", "medium", "low"]),
  estimated_hours: z.number(),
  reasoning: z.string(),
});

const result = await grok.chatStructured(
  [
    { role: "system", content: "Prioritize the task and estimate effort." },
    { role: "user", content: "Fix the login page CSRF vulnerability" },
  ],
  TaskPriority,
  "task_priority"
);

console.log(result.data);
