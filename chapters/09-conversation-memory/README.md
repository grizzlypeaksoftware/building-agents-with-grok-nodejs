# Chapter 9 — Conversation Memory

Three strategies — sliding window, summarization, and hybrid — wrapped in the reusable [ConversationMemory](../../shared/conversation-memory.js) class. Handles tool-call atomicity and serializes to disk.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-simple-chat.js](01-simple-chat.js) | The naive growing-array baseline (`SimpleChat`) |
| 2 | [02-memory-chat-repl.js](02-memory-chat-repl.js) | Interactive REPL using `ConversationMemory` (hybrid) |
| 3 | [03-compare-strategies.js](03-compare-strategies.js) | Run all three strategies over 100 turns and compare |
| 4 | [04-serialize.js](04-serialize.js) | Save and restore conversation state to/from disk |

## Run them

```bash
node chapters/09-conversation-memory/01-simple-chat.js
node chapters/09-conversation-memory/02-memory-chat-repl.js
node chapters/09-conversation-memory/03-compare-strategies.js
node chapters/09-conversation-memory/04-serialize.js
```

## Try this (from the book)

Track "key facts" separately — extract name, location, and preferences as the user shares them, persist them outside the summary, and inject them as part of the system prompt so they survive every rewrite.
