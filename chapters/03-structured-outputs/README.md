# Chapter 3 — Structured Outputs and JSON Mode

Using `response_format` and Zod to make Grok return JSON that matches an exact schema — every time.

This chapter also extends the shared [GrokClient](../../shared/grok-client.js) with a `chatStructured()` method.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-basic-schema.js](01-basic-schema.js) | Raw JSON Schema with `strict: true` |
| 2 | [02-complex-schema.js](02-complex-schema.js) | Nested objects, arrays, and enums (job listings) |
| 3 | [03-zod-schema.js](03-zod-schema.js) | Same idea using Zod + `zodResponseFormat` |
| 4 | [04-agent-action.js](04-agent-action.js) | The decision-making schema every router agent uses |
| 5 | [05-validation-retry.js](05-validation-retry.js) | Conversational retry when semantic validation fails |
| 6 | [06-extract-agent.js](06-extract-agent.js) | Two-phase extraction agent (classify → extract) with a schema registry |
| 7 | [07-grok-client-structured.js](07-grok-client-structured.js) | Using the new `GrokClient.chatStructured()` helper |

## Run them

```bash
node chapters/03-structured-outputs/01-basic-schema.js
node chapters/03-structured-outputs/06-extract-agent.js
```

## Try this (from the book)

1. Add a `resume` document type to the extraction agent.
2. Build a two-pass pipeline: extract people from a news article, then for each person extract their relationship to the story.
3. Run the same extraction 10x at temperature 0 then again at 0.3 — measure determinism.
4. Deliberately create an invalid schema and read the API error.
