# 08 — Troubleshooting

Common failures with the Anthropic MCP server and how to fix them.

---

## 401 — invalid `x-api-key`

```json
{ "type": "error", "error": { "type": "authentication_error", "message": "invalid x-api-key" } }
```

**Cause:** `ANTHROPIC_API_KEY` is missing, malformed, revoked, or for the wrong account.

**Fix:**
1. Confirm the env var is set in the process that runs the server (and in your client's `env` block).
2. Verify the key at https://console.anthropic.com; regenerate if needed.
3. Ensure no stray whitespace/quotes around the value.

**Do not retry** — a 401 will keep failing. Fix the key first.

---

## 400 — missing `anthropic-version` header

```json
{ "type": "error", "error": { "type": "invalid_request_error", "message": "anthropic-version header is required" } }
```

**Cause:** The required `anthropic-version` header wasn't sent.

**Fix:** Ensure `ANTHROPIC_VERSION` is set (default `2023-06-01`). The server sends it automatically; this appears only if it was explicitly cleared.

---

## 400 — `max_tokens` is required

```json
{ "type": "error", "error": { "type": "invalid_request_error", "message": "max_tokens: Field required" } }
```

**Cause:** `anthropic_messages` was called without `max_tokens`.

**Fix:** Always include `max_tokens` (an integer). It is **mandatory** on every Messages request and is also your output cost cap.

---

## 400 — beta header required

```json
{ "type": "error", "error": { "type": "invalid_request_error", "message": "This feature requires the anthropic-beta header" } }
```

**Cause:** You called a beta endpoint (e.g. `/files`) without the beta flag.

**Fix:** Set `ANTHROPIC_BETA` (e.g. `files-api-2025-04-14`) and restart the server.

---

## 429 — rate limit

```json
{ "type": "error", "error": { "type": "rate_limit_error", "message": "rate limit exceeded" } }
```

**Cause:** Too many requests/tokens per minute.

**Fix:**
- The server auto-retries with backoff (`ANTHROPIC_MAX_RETRIES`).
- If persistent: reduce concurrency, spread requests, or move bulk work to Batches.
- Check your account limits in the console.

---

## 529 — overloaded

```json
{ "type": "error", "error": { "type": "overloaded_error", "message": "Overloaded" } }
```

**Cause:** Anthropic is temporarily overloaded (server-side).

**Fix:** Transient — **retry with backoff** (server handles it). For large jobs, shift to off-peak times or the Batches API.

---

## Timeouts

**Symptom:** Request aborts after `ANTHROPIC_TIMEOUT_MS`.

**Fix:** Raise `ANTHROPIC_TIMEOUT_MS` (long extended-thinking calls need more), or reduce `max_tokens` / `thinking.budget_tokens`.

---

## Server won't start

| Symptom | Fix |
|---------|-----|
| `command not found: node` | Install Node ≥ 18; ensure it's on PATH. |
| `Cannot find module .../dist/index.js` | Wrong path in client `args`. Use the absolute path to the built file. |
| Exits immediately | Missing `ANTHROPIC_API_KEY`; set it in `env`. |

---

## Client can't see the tools

1. Confirm the `mcpServers.anthropic` block is valid JSON (see [../examples/claude-desktop-config.json](../examples/claude-desktop-config.json)).
2. Use an **absolute** path in `args`.
3. Restart the MCP client after editing config.
4. Set `LOG_LEVEL=debug` temporarily to inspect startup.

---

## Diagnostic checklist

- [ ] `node --version` ≥ 18.
- [ ] `ANTHROPIC_API_KEY` valid and present in the server's env.
- [ ] Absolute path to server file in client config.
- [ ] `anthropic_models` returns a list (cheap smoke test).
- [ ] `max_tokens` present on every `anthropic_messages` call.
- [ ] For beta endpoints, `ANTHROPIC_BETA` set.

> Verification needed: confirm error messages/status codes with https://docs.anthropic.com/en/api/errors
