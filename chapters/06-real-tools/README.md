# Chapter 6 — Building Real Tools

Real, useful tools that plug into the [ToolRunner](../../shared/tool-runner.js): file system, HTTP, SQLite, Grok's built-in web search, and a composed `search_and_summarize`.

## Files

| # | File | What it shows |
|---|---|---|
| – | [tools/filesystem.js](tools/filesystem.js) | Sandboxed `read_file`, `write_file`, `list_directory` |
| – | [tools/http.js](tools/http.js) | `fetch_url` with timeout and private-network blocking |
| – | [tools/database.js](tools/database.js) | `query_database`, `execute_sql`, `list_tables` (SQLite) |
| – | [tools/composed.js](tools/composed.js) | `search_and_summarize` — a tool that uses Grok internally |
| 1 | [01-web-search.js](01-web-search.js) | Grok's built-in web search (server-side) |
| 2 | [02-research-agent.js](02-research-agent.js) | Full research agent — every tool wired up |
| 3 | [03-simple-research.js](03-simple-research.js) | Minimal version — just `web_search` + `write_file` |

## Setup

Files are written to a sandboxed `./agent-workspace/` directory at the repo root. It's auto-created on first run.

`better-sqlite3` is in `package.json` — run `npm install` if you haven't already.

## Run them

```bash
node chapters/06-real-tools/01-web-search.js
node chapters/06-real-tools/03-simple-research.js
node chapters/06-real-tools/02-research-agent.js
```

## Try this (from the book)

Build a `web_scraper` tool that fetches a URL, strips HTML tags, and returns just the text. Register it alongside the existing tools and ask the research agent: *"Go to the Node.js official blog and summarize the latest three posts. Save the summary to a file."*
