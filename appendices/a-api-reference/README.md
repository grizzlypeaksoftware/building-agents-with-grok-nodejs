# Appendix A — xAI API Reference

Runnable snippets covering the xAI API features used throughout the book.

## Files

| # | File | Covers |
|---|---|---|
| 1 | [01-basic-call.js](01-basic-call.js) | Minimal chat completion with system + user messages and full response inspection |
| 2 | [02-list-models.js](02-list-models.js) | List available models via `/v1/models` |
| 3 | [03-tool-call.js](03-tool-call.js) | Function calling — define a tool, process `tool_calls`, return a result |
| 4 | [04-streaming.js](04-streaming.js) | Streaming completion via `stream: true` |
| 5 | [05-retry-with-backoff.js](05-retry-with-backoff.js) | Generic `withRetry` helper for 429/500/503 errors |

## Quick reference

### Authentication

```js
const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});
```

### Models

| Model | Context | Best for |
|---|---|---|
| `grok-4` | 256K | Complex reasoning, planning, judges, reviews |
| `grok-4-fast` | 2M | Default for most agent work — cheap and fast |

### Common request parameters

| Param | Notes |
|---|---|
| `model` | `grok-4` or `grok-4-fast` |
| `messages` | Array of `{role, content, ...}` |
| `temperature` | Use `0` for agents |
| `max_tokens` | Cap output length |
| `stream` | `true` for streaming |
| `tools` | Function definitions for tool use |
| `tool_choice` | `"auto"`, `"none"`, `"required"`, or specific function |
| `response_format` | `{ type: "json_object" }` to force JSON |

### Finish reasons

- `stop` — completed naturally
- `length` — hit `max_tokens`
- `tool_calls` — model wants to call tools
