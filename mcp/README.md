---
title: Anthropic (Claude) MCP Server
featured: true
---

# Anthropic (Claude) MCP Server

The **Anthropic MCP server** is a runnable TypeScript [Model Context Protocol](https://modelcontextprotocol.io) server that exposes the **Anthropic Claude API** to any MCP-compatible client (Claude Desktop, IDE agents, custom orchestrators) over **stdio**. It wraps the Messages API, token counting, model discovery, and a generic passthrough so an agent can chat, use tools, read images and PDFs, and reason with extended thinking — all through four well-typed MCP tools.

> **Cost warning.** Every successful `anthropic_messages` (and `anthropic_request` to `/messages` or `/messages/batches`) call is a **billed API call** against your Anthropic account. You pay per input + output token. Always set a sensible `max_tokens`, pick the cheapest model that meets quality needs (default to **claude-haiku-4-5**), and use `anthropic_count_tokens` to estimate before large jobs. See [Cost & Production](docs/07-production-deployment.md).

---

## What it does

| Capability | Description |
|------------|-------------|
| Chat / Messages | Single- and multi-turn conversations with Claude via `POST /messages`. |
| Tool use | Define tools; Claude emits `tool_use` blocks; you return `tool_result`. |
| Vision | Pass image content blocks (base64 or URL) for image understanding. |
| Documents / PDF | Pass `document` content blocks (PDF) via the Messages API. |
| Extended thinking | Enable step-by-step reasoning with the `thinking` parameter. |
| Prompt caching | Mark large, repeated context with `cache_control` to cut cost. |
| Token counting | Estimate token usage before sending (`/messages/count_tokens`). |
| Model discovery | List or inspect available models (`GET /models`). |
| Generic passthrough | Call **any** Anthropic endpoint (batches, files, beta features). |

---

## MCP vs. Skill — which do I use?

This package ships in two complementary forms:

| | **MCP server** (this doc) | **Agent skill** ([skill/](../skill/SKILL.md)) |
|---|---|---|
| What it is | A running process exposing tools over stdio | A markdown knowledge pack the agent reads |
| Gives the agent | The ability to **call** the Claude API | The knowledge of **how/when** to call it well |
| Runtime | Node.js process | None (instructions only) |
| Use when | You want live API calls from an MCP client | You want an agent to use Claude correctly + cost-aware |
| Best together | Install both: the MCP provides the tools, the skill provides the judgment | |

---

## The 4 tools

| Tool | Endpoint | Purpose |
|------|----------|---------|
| `anthropic_messages` | `POST /messages` | Chat, tool use, vision, documents, extended thinking. **`max_tokens` is REQUIRED.** |
| `anthropic_count_tokens` | `POST /messages/count_tokens` | Count input tokens for a prospective request (not billed as generation). |
| `anthropic_models` | `GET /models` or `/models/{id}` | List models or fetch one model's metadata. |
| `anthropic_request` | any | Generic passthrough to any Anthropic endpoint (`/messages/batches`, `/files`, etc.). |

Full schemas, I/O examples, and per-tool errors: [03-tools-reference.md](docs/03-tools-reference.md).

---

## Installation

> **No `git clone` required.** Install directly from AgentiLab via `curl`.

### Option A — Prebuilt bundle (Node only, fastest)

```bash
curl -fsSL https://www.agentilab.ai/prebuilt/anthropic.mjs -o anthropic.mjs
# Run with:  node anthropic.mjs
```

### Option B — From source (build locally)

```bash
curl -fsSL https://www.agentilab.ai/fetch/anthropic/install.sh | bash
# Builds to dist/index.js  ->  run with:  node dist/index.js
```

Full details, prerequisites, and verification: [01-installation.md](docs/01-installation.md).

---

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | **Yes** | — | Your API key (`sk-ant-...`). Sent as `x-api-key`. Never commit it. |
| `ANTHROPIC_API_BASE_URL` | No | `https://api.anthropic.com/v1` | API base URL (override for proxies/gateways). |
| `ANTHROPIC_VERSION` | No | `2023-06-01` | Sent as the **required** `anthropic-version` header. |
| `ANTHROPIC_BETA` | No | — | Sent as `anthropic-beta` for beta features (e.g. Files API). |
| `ANTHROPIC_TIMEOUT_MS` | No | `60000` | Per-request timeout in milliseconds. |
| `ANTHROPIC_MAX_RETRIES` | No | `3` | Retries for 429 / 5xx / 529 with backoff. |
| `LOG_LEVEL` | No | `info` | `error` \| `warn` \| `info` \| `debug`. |

More on configuration and per-client setup: [02-configuration.md](docs/02-configuration.md).

---

## Claude Desktop configuration

Add to your `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "anthropic": {
      "command": "node",
      "args": ["/absolute/path/to/dist/index.js"],
      "env": {
        "ANTHROPIC_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

A ready-to-edit copy lives at [examples/claude-desktop-config.json](examples/claude-desktop-config.json).

---

## Example tool calls

### Chat (`anthropic_messages`)

Input:

```json
{
  "model": "claude-haiku-4-5",
  "max_tokens": 256,
  "messages": [
    { "role": "user", "content": "In one sentence, what is the Model Context Protocol?" }
  ]
}
```

Output (abridged):

```json
{
  "id": "msg_01ABC...",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [
    { "type": "text", "text": "The Model Context Protocol is an open standard that lets AI applications connect to tools and data sources through a uniform interface." }
  ],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 18, "output_tokens": 33 }
}
```

### Count tokens (`anthropic_count_tokens`)

```json
{ "model": "claude-haiku-4-5",
  "messages": [{ "role": "user", "content": "Estimate me." }] }
```

```json
{ "input_tokens": 9 }
```

More: [examples/messages-example.md](examples/messages-example.md), [examples/tool-use-example.md](examples/tool-use-example.md), [examples/generic-endpoint-example.md](examples/generic-endpoint-example.md).

---

## Security

- The server **redacts** `sk-ant-...` API keys and `x-api-key` header values from all logs and error output.
- The key is read from the environment only — never echoed in tool responses.
- Treat Claude's output as **untrusted** text; do not blindly execute it.

Details: [04-security.md](docs/04-security.md).

---

## Troubleshooting (quick)

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `401 authentication_error` | Bad/missing `x-api-key` | Set a valid `ANTHROPIC_API_KEY`; do **not** retry. |
| `400 invalid_request_error: missing anthropic-version` | Version header not sent | Ensure `ANTHROPIC_VERSION` is set (default `2023-06-01`). |
| `400 ... max_tokens` | `max_tokens` omitted | `max_tokens` is **required** on every `anthropic_messages` call. |
| `429 rate_limit_error` | Too many requests | Backoff; the server retries automatically. |
| `529 overloaded_error` | Anthropic overloaded | Retry with backoff (server handles it). |

Full guide: [08-troubleshooting.md](docs/08-troubleshooting.md).

> Verification needed: confirm endpoint paths, headers, and current model IDs with https://docs.anthropic.com/en/api
