# Chapter 11 — Agent State Machines

States, transitions, guards, actions, listeners, and checkpointing — wrapped in the reusable [StateMachine](../../shared/state-machine.js) class.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-content-creator.js](01-content-creator.js) | Full content creation agent: RESEARCH → OUTLINE → DRAFT → REVIEW → REVISE → FINALIZE → DONE with quality-gated guards |
| 2 | [02-order-processor.js](02-order-processor.js) | Event-driven order processor with multiple event types (`submit_payment`, `payment_failed`, `retry_payment`, etc.) and retry-limit guards |
| 3 | [03-grok-driven-transitions.js](03-grok-driven-transitions.js) | `grokDrivenTransition` — let Grok pick which event to fire next from the available transitions |

## Run them

```bash
node chapters/11-state-machines/01-content-creator.js
node chapters/11-state-machines/02-order-processor.js
node chapters/11-state-machines/03-grok-driven-transitions.js
```

## Try this (from the book)

Add a `HUMAN_REVIEW` state to the content creator. When the quality score falls between 0.5 and 0.7, the machine waits for an `approve` or `reject` event from outside. Use `machine.checkpoint()` + disk persistence to survive across restarts.
