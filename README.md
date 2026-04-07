# Building AI Agents from Scratch with Grok — Companion Code

Runnable code examples for the book *Building AI Agents from Scratch with Grok: A Developer's Guide to xAI's Most Capable Model*.

Every code listing from the book lives here as a standalone, runnable file, organized chapter-by-chapter so you can follow along as you read.

## Prerequisites

- **Node.js 20+** (for native ES modules and `--env-file` support)
- An **xAI API key** — get one at [console.x.ai](https://console.x.ai)

## Setup

```bash
git clone https://github.com/grizzlypeaksoftware/building-agents-with-grok-nodejs.git
cd building-agents-with-grok-nodejs
npm install
cp .env.example .env
# then edit .env and paste in your XAI_API_KEY
```

Verify your environment:

```bash
node scripts/verify-env.js
```

## Running examples

Every example is a plain Node.js script. Run any of them directly:

```bash
node chapters/01-why-grok/01-first-call.js
node chapters/02-chat-completions/05-grok-client.js
node chapters/05-function-calling/03-tool-loop.js
```

Each chapter folder has its own `README.md` listing the files and the section of the book they correspond to.

## Repository layout

```
.
├── shared/                 # GrokClient and helpers introduced in Ch. 2 and reused later
├── chapters/
│   ├── 01-why-grok/
│   ├── 02-chat-completions/
│   ├── 03-structured-outputs/
│   ├── 04-prompt-engineering/
│   ├── 05-function-calling/
│   ├── 06-real-tools/
│   ├── 07-react-pattern/
│   ├── 08-planning-agents/
│   ├── 09-conversation-memory/
│   ├── 10-persistent-memory-rag/
│   ├── 11-state-machines/
│   ├── 12-router-pattern/
│   ├── 13-agent-coordination/
│   └── 14-production/
├── appendices/
│   ├── a-api-reference/    # runnable snippets for each endpoint
│   └── b-agent-toolkit/    # the complete reusable toolkit from Appendix B
└── scripts/
    └── verify-env.js
```

## Chapter map

### Part I — Foundations
- **Ch 1:** Why Grok? — first API calls, response shape, token tracking
- **Ch 2:** Chat Completions and the Basics — streaming, retries, the `GrokClient` class
- **Ch 3:** Structured Outputs and JSON Mode
- **Ch 4:** Prompt Engineering for Grok

### Part II — Tool-Using Agents
- **Ch 5:** Function Calling — Teaching Grok to Use Tools
- **Ch 6:** Building Real Tools
- **Ch 7:** The ReAct Pattern — Reasoning and Acting
- **Ch 8:** Planning Agents

### Part III — Memory and State
- **Ch 9:** Conversation Memory
- **Ch 10:** Persistent Memory and RAG
- **Ch 11:** Agent State Machines

### Part IV — Multi-Agent Systems
- **Ch 12:** The Router Pattern
- **Ch 13:** Agent Communication and Coordination
- **Ch 14:** Going to Production

### Appendices
- **A:** xAI API Reference
- **B:** The Complete Agent Toolkit

## Conventions

- One file per code listing in the book.
- Files are numbered in the order they appear in each chapter.
- Each file opens with a header comment naming the chapter and listing.
- Earlier chapters inline the client setup (matching the book); from Chapter 2 onward many files import `GrokClient` from [shared/grok-client.js](shared/grok-client.js).
- Plain ES modules — no build step.

## License

[MIT](LICENSE)
