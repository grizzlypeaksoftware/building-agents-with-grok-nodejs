# Chapter 2 — Chat Completions and the Basics

The full chat completions API: messages, system prompts, temperature, streaming, retries — and the reusable `GrokClient` class that every chapter from here on imports.

> The `GrokClient` class itself lives in [shared/grok-client.js](../../shared/grok-client.js) so it can be reused across all later chapters.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-multi-turn.js](01-multi-turn.js) | Multi-turn conversation — appending assistant + user messages each turn |
| 2 | [02-temperature.js](02-temperature.js) | Temperature 0 for consistent agent classification |
| 3 | [03-streaming.js](03-streaming.js) | Basic streaming with `for await` over `delta.content` |
| 4 | [04-stream-with-usage.js](04-stream-with-usage.js) | Streaming + capturing token usage from the final chunk |
| 5 | [05-retry-with-backoff.js](05-retry-with-backoff.js) | Exponential backoff with jitter |
| 6 | [06-test-grok-client.js](06-test-grok-client.js) | Smoke test of the reusable `GrokClient` class |
| 7 | [07-chat.js](07-chat.js) | Terminal chat REPL with `/quit`, `/usage`, `/clear`, `/history` commands |
| 8 | [08-max-tokens.js](08-max-tokens.js) | Capping output length and reading `finish_reason` |
| 9 | [09-diagnostic.js](09-diagnostic.js) | Five-test diagnostic that exercises every concept in the chapter |

## Run them

```bash
node chapters/02-chat-completions/01-multi-turn.js
node chapters/02-chat-completions/06-test-grok-client.js
node chapters/02-chat-completions/07-chat.js
node chapters/02-chat-completions/09-diagnostic.js
```

## Try this (from the book)

1. Add a `/model` command to `07-chat.js` that switches between `grok-4-fast` and `grok-4` mid-conversation.
2. Add a 20-message limit: when exceeded, summarize the oldest messages and replace them with one summary message.
3. Send the same prompt 10x at temperature 0 and 10x at temperature 1.0 — count the unique responses.
4. Extend `GrokClient` to accept an `onRetry` callback that receives the attempt number, the error, and the delay.
