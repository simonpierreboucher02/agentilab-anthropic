---
title: Tools Reference
featured: true
---

# 03 — Tools Reference

The Anthropic MCP server exposes **four tools**. Each maps to one or more Anthropic API endpoints under the base URL `https://api.anthropic.com/v1`.

> **Cost reminder.** `anthropic_messages` and `anthropic_request` (to `/messages` or `/messages/batches`) are **billed**. `anthropic_count_tokens` and `anthropic_models` are not generation calls.

All requests automatically include:
- `x-api-key: <ANTHROPIC_API_KEY>`
- `anthropic-version: <ANTHROPIC_VERSION>` (default `2023-06-01`, **required**)
- `anthropic-beta: <ANTHROPIC_BETA>` (only if set)

---

## 1. `anthropic_messages`

**Endpoint:** `POST /messages`
**Purpose:** The main tool — chat, tool use, vision, documents, extended thinking.
**When to use:** Any time you want Claude to generate a response.

### Input schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `model` | string | **Yes** | e.g. `claude-haiku-4-5`, `claude-sonnet-4-6`, `claude-opus-4-8`. |
| `max_tokens` | integer | **Yes** | Max tokens to generate. **The API rejects requests without it.** |
| `messages` | array | **Yes** | Conversation turns: `{ "role": "user"\|"assistant", "content": ... }`. |
| `system` | string \| array | No | System prompt / instructions. Supports `cache_control` blocks. |
| `temperature` | number | No | `0.0`–`1.0`. Lower = more deterministic. |
| `tools` | array | No | Tool definitions for tool use. |
| `tool_choice` | object | No | `{ "type": "auto" \| "any" \| "tool", "name"? }`. |
| `thinking` | object | No | `{ "type": "enabled", "budget_tokens": N }` for extended thinking. |
| `stop_sequences` | array | No | Strings that stop generation. |
| `top_p`, `top_k` | number | No | Sampling controls. |
| `metadata` | object | No | e.g. `{ "user_id": "..." }`. |

### Output shape

```json
{
  "id": "msg_01...",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [ { "type": "text", "text": "..." } ],
  "stop_reason": "end_turn",
  "usage": {
    "input_tokens": 18,
    "output_tokens": 33,
    "cache_read_input_tokens": 0
  }
}
```

`stop_reason` is one of `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`.

### Example I/O

Input:

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 512,
  "system": "You are a terse assistant.",
  "messages": [{ "role": "user", "content": "Name three primary colors." }],
  "temperature": 0.2
}
```

Output:

```json
{
  "id": "msg_01XyZ",
  "role": "assistant",
  "model": "claude-sonnet-4-6",
  "content": [{ "type": "text", "text": "Red, blue, yellow." }],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 24, "output_tokens": 7 }
}
```

### Common errors

| Code | Type | Cause |
|------|------|-------|
| 400 | `invalid_request_error` | Missing `max_tokens`, malformed `messages`, missing version header. |
| 401 | `authentication_error` | Bad `x-api-key`. |
| 429 | `rate_limit_error` | Throughput exceeded. |
| 529 | `overloaded_error` | Anthropic temporarily overloaded. |

---

## 2. `anthropic_count_tokens`

**Endpoint:** `POST /messages/count_tokens`
**Purpose:** Estimate input token count for a prospective request — cheap, not a generation call.
**When to use:** Before large/expensive jobs, to budget cost and stay under context limits.

### Input schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `model` | string | **Yes** | Model the request will target. |
| `messages` | array | **Yes** | Same shape as `anthropic_messages`. |
| `system` | string \| array | No | System prompt to include in the count. |
| `tools` | array | No | Tool definitions add to the count. |

### Output

```json
{ "input_tokens": 2095 }
```

### Example

Input:

```json
{
  "model": "claude-opus-4-8",
  "system": "You are a contract analyst.",
  "messages": [{ "role": "user", "content": "Summarize the attached 40-page contract..." }]
}
```

Output:

```json
{ "input_tokens": 18342 }
```

Use this to confirm you fit the context window and to estimate cost before paying for generation.

---

## 3. `anthropic_models`

**Endpoint:** `GET /models` (list) or `GET /models/{id}` (one).
**Purpose:** Discover available models and their metadata.
**When to use:** At setup, in maintenance checks, or when validating a model ID.

### Input schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `model` | string | No | If provided, fetch that one model (`GET /models/{id}`). Omit to list all. |

### Output (list)

```json
{
  "data": [
    { "id": "claude-opus-4-8", "type": "model", "display_name": "Claude Opus 4.8" },
    { "id": "claude-sonnet-4-6", "type": "model", "display_name": "Claude Sonnet 4.6" },
    { "id": "claude-haiku-4-5", "type": "model", "display_name": "Claude Haiku 4.5" }
  ]
}
```

### Example (single)

Input: `{ "model": "claude-haiku-4-5" }`

Output:

```json
{ "id": "claude-haiku-4-5", "type": "model", "display_name": "Claude Haiku 4.5" }
```

---

## 4. `anthropic_request` (generic passthrough)

**Endpoint:** **any** path under the base URL.
**Purpose:** Call any Anthropic endpoint not covered by the typed tools — batches, files, citations, beta features.
**When to use:** When you need an endpoint the other three tools don't expose.

### Input schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `method` | string | No | HTTP method. Default `POST` (or `GET` when no body). |
| `path` | string | **Yes** | Path relative to base URL, e.g. `/messages/batches`. |
| `body` | object | No | JSON request body. |

Auth and version/beta headers are injected automatically.

### Example A — Create a message batch (50% cost discount)

`POST /messages/batches`:

```json
{
  "method": "POST",
  "path": "/messages/batches",
  "body": {
    "requests": [
      {
        "custom_id": "req-1",
        "params": {
          "model": "claude-haiku-4-5",
          "max_tokens": 256,
          "messages": [{ "role": "user", "content": "Summarize: ..." }]
        }
      },
      {
        "custom_id": "req-2",
        "params": {
          "model": "claude-haiku-4-5",
          "max_tokens": 256,
          "messages": [{ "role": "user", "content": "Summarize: ..." }]
        }
      }
    ]
  }
}
```

Output (abridged):

```json
{ "id": "msgbatch_01...", "processing_status": "in_progress", "request_counts": { "processing": 2 } }
```

### Example B — Poll a batch

```json
{ "method": "GET", "path": "/messages/batches/msgbatch_01..." }
```

### Example C — Count tokens via passthrough

Equivalent to `anthropic_count_tokens`, shown to illustrate passthrough flexibility:

```json
{
  "method": "POST",
  "path": "/messages/count_tokens",
  "body": {
    "model": "claude-haiku-4-5",
    "messages": [{ "role": "user", "content": "How many tokens is this?" }]
  }
}
```

### Example D — Beta `/files` upload (requires `ANTHROPIC_BETA`)

The Files API is a beta feature, so you **must** set `ANTHROPIC_BETA` (e.g. `files-api-2025-04-14`) before calling it:

```json
{
  "method": "GET",
  "path": "/files"
}
```

If `ANTHROPIC_BETA` is not set, beta endpoints return `400 invalid_request_error` indicating the beta header is required.

> Verification needed: confirm `/files` beta flag and request format with https://docs.anthropic.com/en/api

### Common errors

Same `{ "type": "error", "error": { "type", "message" } }` shape as the other tools — see [05-error-handling.md](05-error-handling.md).
