# Reliability

Designing a Claude integration that stays up under load, overload, and partial failures.

## Timeouts

Set explicit timeouts so a slow request doesn't hang your app.

```python
from anthropic import Anthropic
client = Anthropic(timeout=60.0, max_retries=3)
```

```typescript
const client = new Anthropic({ timeout: 60_000, maxRetries: 3 });
```

For large outputs, **stream** instead of relying on a long single-response timeout (above ~16K tokens, non-streaming requests risk SDK HTTP timeouts).

## Handle overload (529)

`529 overloaded_error` is transient. The SDKs retry it with backoff. For sustained overload:

- Retry with exponential backoff + jitter (see [02-rate-limits-and-retries.md](02-rate-limits-and-retries.md)).
- **Fall back to a less-loaded model** (e.g. Haiku) when appropriate.
- Queue requests and drain at a controlled rate.

```python
import anthropic

def with_fallback(messages):
    for model in ["claude-sonnet-4-6", "claude-haiku-4-5"]:
        try:
            return client.messages.create(model=model, max_tokens=1024, messages=messages)
        except anthropic.OverloadedError:
            continue
    raise RuntimeError("all models overloaded")
```

## Handle every stop_reason

Don't assume `end_turn`:

```python
sr = resp.stop_reason
if sr == "end_turn":
    use(resp)
elif sr == "max_tokens":
    # truncated — raise max_tokens or continue the generation
    ...
elif sr == "refusal":
    # surface to user; don't blind-retry the same prompt
    ...
elif sr == "tool_use":
    # run the tool, continue the loop
    ...
elif sr == "pause_turn":
    # server-side tool loop paused — re-send to resume
    ...
```

## Idempotency & retries

Message generation isn't idempotent (same prompt may give different output). If a request times out but may have succeeded, prefer **not** double-charging users for side effects — gate destructive tool actions behind your own idempotency keys.

## Circuit breaking

If the API is failing repeatedly, stop hammering it:

- Track recent failure rate; open a circuit (return cached/fallback responses) when it spikes.
- Probe periodically; close the circuit when healthy.

## Graceful degradation

| Failure | Degrade to |
|---|---|
| Overload / rate limit | Cheaper model, queue, or cached answer |
| Long latency | Stream partial output; show progress |
| Total outage | Friendly error + retry-later; don't crash |

## Observability

- Log `request_id` (from response/error) for every call — essential for support.
- Track `usage` for cost and to detect anomalies.
- Monitor rate-limit headers to anticipate throttling.
- Check [status.anthropic.com](https://status.anthropic.com) during incidents.

## Health checks

A cheap liveness probe:

```python
client.models.list()  # lightweight; confirms key + connectivity
```

Avoid burning tokens on health checks — use the models endpoint, not a Messages call.
