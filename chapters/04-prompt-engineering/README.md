# Chapter 4 — Prompt Engineering for Grok

System prompt patterns, few-shot, chain-of-thought, and a measurement-driven approach to picking the best prompting strategy.

This chapter introduces the reusable [PromptTemplate](../../shared/prompt-template.js) class.

## Files

| # | File | What it shows |
|---|---|---|
| 1 | [01-few-shot-classifier.js](01-few-shot-classifier.js) | Few-shot intent classifier using user/assistant pairs in the messages array |
| 2 | [02-cot-diagnosis.js](02-cot-diagnosis.js) | Chain-of-thought + structured output for bug diagnosis |
| 3 | [03-prompt-template-usage.js](03-prompt-template-usage.js) | Using `PromptTemplate` and `createMessages` with `GrokClient` |
| 4 | [04-prompt-harness.js](04-prompt-harness.js) | Compare four prompting strategies head-to-head with metrics |

## Run them

```bash
node chapters/04-prompt-engineering/01-few-shot-classifier.js
node chapters/04-prompt-engineering/04-prompt-harness.js
```

## Try this (from the book)

1. Add a fifth `role-play` strategy to the harness — does the persona actually help?
2. Build a SQL-from-natural-language `PromptTemplate` and evaluate validity over five questions.
3. A/B test a single prompt at temperatures 0, 0.5, and 1.0 and measure consistency.
4. Add a `compose()` method to `PromptTemplate` that combines two templates.
