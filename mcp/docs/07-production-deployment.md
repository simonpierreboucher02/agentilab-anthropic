# 07 — Production Deployment

Running the Anthropic MCP server reliably and **cost-effectively** in production.

---

## Deployment models

### stdio (local / co-located)

The default. The MCP client launches `node dist/index.js` (or `node anthropic.mjs`) as a child process and talks over stdio.

- Simplest; lowest latency to the client.
- Best for desktop apps and single-host agents.
- Lifecycle is tied to the client.

### Container

Wrap the server in a container for managed/server-side deployments.

```dockerfile
FROM node:20-slim
WORKDIR /app
COPY anthropic.mjs ./
# Key is injected at runtime, NEVER baked into the image
ENTRYPOINT ["node", "anthropic.mjs"]
```

Run with the key injected at runtime:

```bash
docker run --rm -i \
  -e ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY" \
  -e ANTHROPIC_VERSION="2023-06-01" \
  -e ANTHROPIC_MAX_RETRIES="3" \
  anthropic-mcp
```

> The MCP host must connect over stdio (`-i`). Never put the key in the image, in build args, or in VCS.

---

## Secrets management

- Inject `ANTHROPIC_API_KEY` from a secret manager (AWS Secrets Manager, Vault, GCP Secret Manager, k8s Secret) — not from a file in the repo.
- Use distinct keys per environment.
- Establish a rotation procedure; revoke on suspected exposure.
- The server redacts keys in logs, but still treat logs as sensitive (they contain prompt/response content).

---

## Cost and rate monitoring

Every billed response includes `usage`. Aggregate it:

| Metric | Source | Why |
|--------|--------|-----|
| Input tokens | `usage.input_tokens` | Drives input cost; watch for bloated context. |
| Output tokens | `usage.output_tokens` | Drives output cost; cap via `max_tokens`. |
| Cache reads | `usage.cache_read_input_tokens` | Confirms caching savings. |
| 429 rate | error counts | Indicates you're hitting limits. |
| 529 rate | error counts | Indicates overload; shift to off-peak/batches. |

Practical controls:
- Set tight `max_tokens` per route/task type.
- Default to **Haiku**; escalate per task.
- Run `anthropic_count_tokens` to estimate input cost before large jobs.
- Alert on daily spend and on sudden token spikes.

---

## Prompt caching savings

For workloads with large, stable context (system prompts, long docs, tool schemas reused across calls), mark them `cache_control: { type: "ephemeral" }`. Cached input tokens are billed at a large discount on cache hits.

- Confirm hits via `cache_read_input_tokens` > 0.
- Keep the cached prefix **identical** across calls — any change invalidates the cache.
- Caches are short-lived; design for frequent reuse within the window.

> Verification needed: confirm cache TTL and pricing with https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching

---

## Message Batches (50% off)

For large, non-interactive jobs (bulk summarization, classification, evals), use the Batches API via `anthropic_request` to `POST /messages/batches`. Batch processing is billed at roughly **50% of standard rates**.

- Submit many requests with `custom_id`s, poll for completion, then fetch results.
- Ideal for throughput-insensitive workloads where latency doesn't matter.
- See [../examples/generic-endpoint-example.md](../examples/generic-endpoint-example.md).

> Verification needed: confirm batch discount and limits with https://docs.anthropic.com/en/docs/build-with-claude/batch-processing

---

## Reliability

| Concern | Setting / practice |
|---------|--------------------|
| Transient 429/5xx/529 | `ANTHROPIC_MAX_RETRIES` (default 3) with backoff. |
| Slow calls | Tune `ANTHROPIC_TIMEOUT_MS`; raise for extended thinking. |
| Observability | `LOG_LEVEL=info` in prod; structured logs with `request_id`. |
| Restarts | Run under a supervisor (systemd, container orchestrator). |
| Outbound access | Allow HTTPS egress to `ANTHROPIC_API_BASE_URL` only. |

---

## Production checklist

- [ ] Key injected from a secret manager; never in image/VCS.
- [ ] Per-environment keys + rotation procedure.
- [ ] `max_tokens` capped per task; cheapest viable model selected.
- [ ] Prompt caching on stable context; cache hits verified.
- [ ] Batches used for bulk, non-interactive work.
- [ ] `usage` metrics aggregated; spend alerts configured.
- [ ] Retries/timeouts tuned; logs structured with `request_id`.
