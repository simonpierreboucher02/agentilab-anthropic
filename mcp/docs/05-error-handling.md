# 05 — Error Handling

The Anthropic API returns a consistent error envelope. The MCP server surfaces it, retries transient failures, and redacts secrets.

---

## Error shape

All API errors share this structure:

```json
{
  "type": "error",
  "error": {
    "type": "rate_limit_error",
    "message": "Number of requests has exceeded your rate limit..."
  },
  "request_id": "req_01ABC..."
}
```

Always log `request_id` — Anthropic support uses it to investigate.

---

## Status codes and types

| HTTP | `error.type` | Meaning | Retry? | Reaction |
|------|--------------|---------|--------|----------|
| 400 | `invalid_request_error` | Malformed request (missing `max_tokens`, bad `messages`, missing version/beta header). | **No** | Fix the request and resend. |
| 401 | `authentication_error` | Invalid/missing `x-api-key`. | **No** | Fix `ANTHROPIC_API_KEY`. Do not retry. |
| 403 | `permission_error` | Key lacks access to the resource. | No | Check key permissions. |
| 404 | `not_found_error` | Unknown endpoint/model/resource. | No | Fix path or model ID. |
| 413 | `request_too_large` | Payload too big. | No | Reduce input; use batches/files. |
| 429 | `rate_limit_error` | Rate/throughput exceeded. | **Yes** | Backoff (server auto-retries). |
| 500 | `api_error` | Internal server error. | **Yes** | Backoff. |
| 529 | `overloaded_error` | Anthropic temporarily overloaded. | **Yes** | Backoff (server auto-retries). |

---

## Built-in retry behavior

The server automatically retries **429, 5xx, and 529** with exponential backoff, up to `ANTHROPIC_MAX_RETRIES` (default `3`). It honors the `Retry-After` header when present.

It does **not** retry 4xx errors other than 429 (those indicate a client mistake — retrying wastes calls and money).

```
attempt 1 -> 429 -> wait ~1s
attempt 2 -> 529 -> wait ~2s
attempt 3 -> 200 -> success
```

If retries are exhausted, the original error envelope is returned.

---

## Timeouts

Requests exceeding `ANTHROPIC_TIMEOUT_MS` (default `60000`) are aborted with a typed timeout error. Long extended-thinking calls may need a higher value.

---

## How agents should react

| Situation | Correct reaction |
|-----------|------------------|
| 401 | Stop. Surface "invalid API key". **Never retry** — it will keep failing and may look like abuse. |
| 400 missing `max_tokens` | Add `max_tokens` and resend. |
| 400 missing version header | Ensure `ANTHROPIC_VERSION` is set. |
| 400 beta required | Set `ANTHROPIC_BETA` for the feature. |
| 429 | Let the server backoff/retry; if persistent, reduce request rate. |
| 529 | Transient — retry with backoff; consider lower load or off-peak batching. |
| Timeout | Increase `ANTHROPIC_TIMEOUT_MS` or reduce `max_tokens`/thinking budget. |

---

## Cost-aware error handling

- A failed **billed** call may still consume partial resources; avoid blind retry loops on 4xx.
- Validate inputs (and run `anthropic_count_tokens`) **before** large jobs so a 400 doesn't waste a round trip.

See also: [08-troubleshooting.md](08-troubleshooting.md).

> Verification needed: confirm the full status/type list with https://docs.anthropic.com/en/api/errors
