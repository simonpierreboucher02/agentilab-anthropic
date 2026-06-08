# Rate limits & retries

## The limits

Limits are per organization, scaled by usage tier:

| Limit | Meaning |
|---|---|
| RPM | Requests per minute |
| ITPM | Input tokens per minute |
| OTPM | Output tokens per minute |
| TPD | Tokens per day (some tiers) |

Exceeding any returns `429 rate_limit_error`. Overload returns `529 overloaded_error`. Server errors return `5xx`.

## Read the headers

| Header | Use |
|---|---|
| `retry-after` | Wait this many seconds before retrying |
| `anthropic-ratelimit-requests-remaining` | Throttle proactively |
| `anthropic-ratelimit-tokens-remaining` | Throttle proactively |
| `anthropic-ratelimit-*-reset` | When the window resets |

## SDK auto-retry

Both SDKs retry `429`, `5xx`, and `529` with exponential backoff and honor `retry-after`.

**Python:**

```python
from anthropic import Anthropic
client = Anthropic(max_retries=5, timeout=60.0)
```

**TypeScript:**

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic({ maxRetries: 5, timeout: 60_000 });
```

## Per-request override

```python
client.with_options(max_retries=8).messages.create(...)
```

## Manual backoff with jitter (raw HTTP)

```python
import os, time, random, httpx

HEADERS = {
    "x-api-key": os.environ["ANTHROPIC_API_KEY"],
    "anthropic-version": "2023-06-01",
    "content-type": "application/json",
}

def call(body, attempts=6):
    for i in range(attempts):
        r = httpx.post("https://api.anthropic.com/v1/messages",
                       headers=HEADERS, json=body, timeout=60)
        if r.status_code < 400:
            return r.json()
        if r.status_code in (429, 500, 502, 503, 529):
            wait = float(r.headers.get("retry-after", min(2 ** i, 30)))
            time.sleep(wait + random.uniform(0, 1))  # full jitter
            continue
        r.raise_for_status()  # non-retryable (400/401/403/404)
    raise RuntimeError("retries exhausted")
```

## Proactive throttling

To stay under limits at high volume:

- **Concurrency cap** — limit simultaneous in-flight requests (e.g. a semaphore).
- **Token budgeting** — track tokens/minute against ITPM/OTPM; queue when near the cap.
- **Backpressure** — when `remaining` headers drop low, slow down before you hit 429.

```python
import asyncio
sem = asyncio.Semaphore(10)  # max 10 concurrent

async def guarded(coro):
    async with sem:
        return await coro
```

## What NOT to retry

`400`, `401`, `403`, `404` are client errors — retrying won't help. Fix the request/key/permissions instead.

## Increase limits

Higher tiers (reached by cumulative spend over time) raise your limits. For large launches, contact Anthropic about higher-tier or committed-use limits.

See also [02-api-reference/11-errors-and-rate-limits.md](../02-api-reference/11-errors-and-rate-limits.md).
