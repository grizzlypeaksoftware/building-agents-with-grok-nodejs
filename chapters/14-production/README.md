# Chapter 14 — Going to Production

The complete production wrapper: Express server, cost tracking, rate limiting, structured logging, prompt-injection guards, multi-provider failover, tests, and async job pattern.

This chapter is the culmination — it wraps the `ResearchSystem` from Chapter 13 in everything you need to deploy.

## Files

| # | File | What it shows |
|---|---|---|
| – | [src/cost-tracker.js](src/cost-tracker.js) | Token → dollars + per-user budget |
| – | [src/rate-limiter.js](src/rate-limiter.js) | Token-bucket sliding-window limiter |
| – | [src/agent-logger.js](src/agent-logger.js) | Structured JSON logger with child contexts |
| – | [src/security.js](src/security.js) | `SecurityFilter` (prompt injection) and `ToolPermissions` (RBAC) |
| – | [src/failover-client.js](src/failover-client.js) | `FailoverClient` with circuit breaker across providers |
| 1 | [server.js](server.js) | Full production Express server |
| 2 | [async-server.js](async-server.js) | Async job queue pattern (`POST` returns task ID, poll for status) |
| 3 | [tests/rate-limiter.test.js](tests/rate-limiter.test.js) | `node:test` unit tests for the rate limiter |
| 4 | [tests/blackboard.test.js](tests/blackboard.test.js) | `node:test` unit tests for the blackboard |

## Run them

```bash
node chapters/14-production/server.js
node chapters/14-production/async-server.js

# Tests
node --test chapters/14-production/tests/rate-limiter.test.js
node --test chapters/14-production/tests/blackboard.test.js
```

## Hit the API

```bash
curl http://localhost:3000/health

curl -X POST http://localhost:3000/api/agent \
  -H "Content-Type: application/json" \
  -d '{"message": "Research the impact of LLMs on software engineering", "userId": "demo"}'

curl http://localhost:3000/api/costs
```

## Try this (from the book)

Add a WebSocket endpoint at `/ws/agent` that streams pipeline progress (research started, analysis started, draft ready, review complete) to the client in real time.
