# Chapter 7 — The ReAct Pattern

Reasoning + Acting. This chapter implements ReAct two ways and ships a production [ReActAgent](../../shared/react-agent.js) class with iteration limits, tool-call budgets, timeouts, repetition detection, and forced finishing.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-react-fc.js](01-react-fc.js) | ReAct via function calling — uses `ToolRunner` + a reasoning system prompt |
| 2 | [02-react-explicit.js](02-react-explicit.js) | Explicit Thought/Action/Observation prompting (with parser) |
| 3 | [03-react-demo.js](03-react-demo.js) | Production `ReActAgent` answering "How many Eiffel Towers stack into the Burj Khalifa?" |

## Run them

```bash
node chapters/07-react-pattern/01-react-fc.js
node chapters/07-react-pattern/02-react-explicit.js
node chapters/07-react-pattern/03-react-demo.js
```

## Try this (from the book)

Add a `verbose` mode to `ReActAgent` that prints the full reasoning trace as the agent runs, then ask: *"Compare the population density of Japan and Australia. Which has higher density and by what factor?"*
