---
title: Anthropic (Claude) API
featured: true
---

# Anthropic (Claude) API

The **Claude API** (also called the Anthropic API or the Claude Developer Platform) is a REST API for building applications on top of Anthropic's Claude family of large language models. Everything goes through a single primary endpoint — `POST /v1/messages` — which handles plain chat, multi-turn conversations, tool use (function calling), vision, document/PDF understanding, extended thinking, prompt caching, and streaming.

This documentation set is part of **AgentiLab** and covers the API end to end: authentication, every endpoint, runnable code in curl / Python / TypeScript, agent integrations, production patterns, and recipes.

> All code reads the API key from an environment variable (`ANTHROPIC_API_KEY`). **Never hardcode your key.**

---

## What you can build

- **Chatbots & assistants** — multi-turn conversation with system prompts.
- **Agents** — Claude calls your tools in a loop to take real actions.
- **Document Q&A / RAG** — feed PDFs, images, or retrieved context; cite sources.
- **Structured extraction** — force JSON output via tool use.
- **Vision** — analyze images (charts, screenshots, photos).
- **Batch jobs** — process up to 100,000 requests asynchronously at **50% cost**.

---

## Quickstart

### 1. Set your key

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

### 2. Python SDK

```bash
pip install anthropic
```

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

message = client.messages.create(
    model="claude-haiku-4-5",   # cheap, fast default
    max_tokens=1024,            # REQUIRED
    messages=[{"role": "user", "content": "Hello, Claude!"}],
)

print(message.content[0].text)
```

### 3. TypeScript SDK

```bash
npm install @anthropic-ai/sdk
```

```typescript
import Anthropic from "@anthropic-ai/sdk";

// Reads ANTHROPIC_API_KEY from the environment automatically
const client = new Anthropic();

const message = await client.messages.create({
  model: "claude-haiku-4-5",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Hello, Claude!" }],
});

for (const block of message.content) {
  if (block.type === "text") console.log(block.text);
}
```

### 4. curl (raw HTTP)

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-haiku-4-5",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Hello, Claude!"}]
  }'
```

---

## Base URL & authentication

| Item | Value |
|---|---|
| Base URL | `https://api.anthropic.com/v1` |
| Auth header | `x-api-key: <ANTHROPIC_API_KEY>` |
| **Required** version header | `anthropic-version: 2023-06-01` |
| Content type | `content-type: application/json` |
| Optional beta header | `anthropic-beta: <feature1,feature2>` (e.g. Files API) |

Three headers are required on every request: `x-api-key`, `anthropic-version`, and `content-type`. See [01-getting-started/02-authentication-and-headers.md](01-getting-started/02-authentication-and-headers.md).

---

## Models

| Model | Model ID | Context | Tier |
|---|---|---|---|
| Claude Opus 4.8 | `claude-opus-4-8` | 1M | Most capable |
| Claude Opus 4.7 | `claude-opus-4-7` | 1M | Most capable (prev gen) |
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | 1M | Balanced |
| Claude Haiku 4.5 | `claude-haiku-4-5` | 200K | Fast & cheap |

Use `claude-haiku-4-5` as the cheap default for examples and high-volume work; step up to Sonnet or Opus when you need more capability. Full table and capability lookup in [00-overview/04-models-overview.md](00-overview/04-models-overview.md).

> Verification needed: confirm current model IDs, context windows, and pricing with https://docs.anthropic.com/en/api

---

## Cost awareness

Token usage is billed (input + output). To control spend:

- **Set `max_tokens` deliberately** — it caps output cost.
- **Pick the cheapest model that works** — Haiku for simple tasks.
- **Use prompt caching** (`cache_control`) to cut cost on repeated context by up to ~90%.
- **Use the Message Batches API** for non-urgent work — **50% cheaper**.

See [05-production-patterns/01-cost-control.md](05-production-patterns/01-cost-control.md).

---

## Folder map

| Folder | Contents |
|---|---|
| `00-overview/` | What the API is, use cases, design/auth, models, Messages concepts |
| `01-getting-started/` | Account & key, headers, first request, env vars, rate limits |
| `02-api-reference/` | Every endpoint & feature: Messages, tools, vision, thinking, caching, batches, files, streaming, errors |
| `03-code-examples/` | curl, Python, TypeScript, JavaScript, Node/Express backend, React frontend |
| `04-agent-integrations/` | Claude as agent, tool loop, MCP, this provider's MCP server, RAG |
| `05-production-patterns/` | Cost control, retries, streaming, security, reliability |
| `06-recipes/` | Chatbot, agent, extraction, document QA, caching, batch |
| `07-reference/` | Glossary, FAQ, troubleshooting, pricing notes, links |

---

## Agent-fetch note (AgentiLab)

This documentation is designed to be machine-fetchable. Agents working inside AgentiLab can:

- **`/fetch`** any file in this set by its path to read the raw Markdown.
- Run the provider's **`install.sh`** to install the prebuilt MCP server for the Claude API (see [04-agent-integrations/04-mcp-server-integration.md](04-agent-integrations/04-mcp-server-integration.md)).
- Use the **prebuilt** MCP server binaries shipped with this provider, which expose `anthropic_messages`, `anthropic_count_tokens`, `anthropic_models`, and `anthropic_request` tools. Configure with the `ANTHROPIC_API_KEY` environment variable.

---

## Disclaimer

This is community/AgentiLab documentation, not an official Anthropic product. API behavior, model IDs, pricing, and limits change over time. Always cross-check load-bearing details against the official docs:

- API reference: https://docs.anthropic.com/en/api
- Models & pricing: https://docs.anthropic.com/en/docs/about-claude/models

Items marked `> Verification needed:` should be confirmed before relying on them in production.
