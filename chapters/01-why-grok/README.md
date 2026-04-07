# Chapter 1 — Why Grok?

Your first contact with the xAI API. By the end of this chapter, you have a working Node.js project that talks to Grok and you understand exactly what comes back.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-first-call.js](01-first-call.js) | The minimal first API call |
| 2 | [02-inspect-response.js](02-inspect-response.js) | Same call, but prints the full response object so you can see every field |
| 3 | [03-usage-tracker.js](03-usage-tracker.js) | A simple token usage tracker — the seed that grows into the cost-monitoring module by Ch 8 |
| 4 | [04-question-answerer.js](04-question-answerer.js) | A complete CLI question-answerer with system prompt, latency timing, and error handling |

## Run them

```bash
node chapters/01-why-grok/01-first-call.js
node chapters/01-why-grok/02-inspect-response.js
node chapters/01-why-grok/03-usage-tracker.js
node chapters/01-why-grok/04-question-answerer.js "What causes the northern lights?"
```

## Try this (from the book)

1. Switch `grok-4-fast` to `grok-4` in `04-question-answerer.js` and compare latency / token counts.
2. Add `max_tokens: 50` to the API call and ask a question that needs a long answer — check the `finish_reason`.
3. Loop over three questions and compute the average tokens-per-response and average latency.
4. Send an empty `messages: []` array, then a message with an invalid role (`role: "admin"`) — read the errors.
