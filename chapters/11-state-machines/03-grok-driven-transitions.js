// Chapter 11 — Agent State Machines
// Listing: grokDrivenTransition — let Grok pick which event to trigger next
// Run: node chapters/11-state-machines/03-grok-driven-transitions.js

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";
import { StateMachine } from "../../shared/state-machine.js";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

const EventChoice = z.object({
  event: z.string().describe("The event to trigger"),
  reasoning: z.string().describe("Why this event was chosen"),
});

export async function grokDrivenTransition(machine, situation) {
  const availableEvents = machine.getAvailableEvents();

  if (availableEvents.length === 0) return null;
  if (availableEvents.length === 1) return availableEvents[0];

  const response = await client.chat.completions.create({
    model: "grok-4",
    messages: [
      {
        role: "system",
        content: `You are a workflow controller. Based on the current state and situation, choose the most appropriate next event to trigger.

Current state: ${machine.getState()}
Available events: ${availableEvents.join(", ")}
Workflow context: ${JSON.stringify(machine.context, null, 2)}`,
      },
      {
        role: "user",
        content: `Current situation: ${situation}\n\nWhich event should be triggered next?`,
      },
    ],
    response_format: zodResponseFormat(EventChoice, "event_choice"),
    temperature: 0.2,
  });

  const choice = JSON.parse(response.choices[0].message.content);
  console.log(`[Grok] Chose event "${choice.event}": ${choice.reasoning}`);

  return choice.event;
}

// Demo: a tiny support-ticket triage machine
const machine = new StateMachine({
  name: "triage",
  initialState: "NEW",
  context: { ticket: "My order #1234 hasn't shipped after 10 days." },
});

machine.addState("NEW");
machine.addState("BILLING");
machine.addState("SHIPPING");
machine.addState("TECHNICAL");
machine.addState("RESOLVED");

machine.addTransition({ from: "NEW", to: "BILLING", event: "route_billing" });
machine.addTransition({ from: "NEW", to: "SHIPPING", event: "route_shipping" });
machine.addTransition({ from: "NEW", to: "TECHNICAL", event: "route_technical" });
machine.addTransition({ from: "BILLING", to: "RESOLVED", event: "resolve" });
machine.addTransition({ from: "SHIPPING", to: "RESOLVED", event: "resolve" });
machine.addTransition({ from: "TECHNICAL", to: "RESOLVED", event: "resolve" });

machine.on("stateChange", ({ from, to, event }) => {
  console.log(`  ${from || "START"} → ${to} [${event}]`);
});

await machine.start();

const event = await grokDrivenTransition(
  machine,
  `Triage this ticket: "${machine.context.ticket}"`
);
await machine.send(event);

await machine.send("resolve");

console.log("\nFinal state:", machine.getState());
