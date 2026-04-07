# Chapter 12 — The Router Pattern

A router classifies incoming requests via Grok structured output and dispatches them to specialist agents. Each specialist has a focused system prompt and purpose-built tools.

## Files

| # | File | What it shows |
|---|---|---|
| – | [specialist-agent.js](specialist-agent.js) | `SpecialistAgent` class — focused tool-using agent |
| – | [specialists.js](specialists.js) | Three concrete specialists: research, writing, coding |
| – | [router.js](router.js) | `Router` — Zod-based classification + dispatch |
| 1 | [01-router-demo.js](01-router-demo.js) | Register specialists and route a batch of requests |
| 2 | [02-routed-conversation.js](02-routed-conversation.js) | `RoutedConversation` REPL with context across specialist boundaries |
| 3 | [03-resilient-router.js](03-resilient-router.js) | `ResilientRouter` (retries + fallback) and `CachedRouter` (keyword shortcuts) |

## Run them

```bash
node chapters/12-router-pattern/01-router-demo.js
node chapters/12-router-pattern/02-routed-conversation.js
node chapters/12-router-pattern/03-resilient-router.js
```

## Try this (from the book)

Add a fourth Data Analysis specialist that parses CSV/JSON, computes basic statistics, and formats results as tables. Update the router and test with: *"analyze this sales data and find the top-performing regions."*
