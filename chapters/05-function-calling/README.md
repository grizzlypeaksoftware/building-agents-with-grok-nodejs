# Chapter 5 — Function Calling

Teaching Grok to use tools. The chapter culminates in the reusable [ToolRunner](../../shared/tool-runner.js) class that drives every agent in Part II onward.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-tool-schemas.js](01-tool-schemas.js) | The three tool schemas: calculator, time, weather |
| 2 | [02-tool-handlers.js](02-tool-handlers.js) | Handler implementations + the `toolHandlers` map |
| 3 | [03-tool-loop.js](03-tool-loop.js) | The full tool-use loop, written by hand (before `ToolRunner`) |
| 4 | [04-multi-tool-demo.js](04-multi-tool-demo.js) | Same task using `ToolRunner` — parallel tool calls |
| 5 | [05-grok-agent-client.js](05-grok-agent-client.js) | A `GrokAgentClient` wrapper with `registerTool()` |

## Run them

```bash
node chapters/05-function-calling/03-tool-loop.js
node chapters/05-function-calling/04-multi-tool-demo.js
```

## Try this (from the book)

Add a `unit_converter` tool with `from_unit`, `to_unit`, and `value` parameters using `enum` for the supported units. Register it with the runner and ask: *"If the temperature in Tokyo is 27°C, what is that in Fahrenheit? And how many kilometers is a marathon (26.2 miles)?"* Grok should call the converter twice in parallel.
