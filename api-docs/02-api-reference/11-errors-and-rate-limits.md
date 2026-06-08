# Errors & rate limits

## Error body shape

Every non-2xx response uses the same JSON envelope:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "messages: roles must alternate between \"user\" and \"assistant\""
  },
  "request_id": "req_011CSHoEeqs5C35K2UUqR7Fy"
}
```

Include `request_id` when contacting support.

## Error types & codes

| HTTP | `error.type` | Retryable | Cause |
|---|---|---|---|
| 400 | `invalid_request_error` | No | Bad params, missing `max_tokens`, missing `anthropic-version`, bad message order |
| 401 | `authentication_error` | No | Missing/invalid/revoked `x-api-key` |
| 403 | `permission_error` | No | Key lacks access to model/feature; billing issue |
| 404 | `not_found_error` | No | Bad model ID or endpoint |
| 413 | `request_too_large` | No | Body/input too big |
| 429 | `rate_limit_error` | **Yes** | RPM/ITPM/OTPM exceeded |
| 500 | `api_error` | **Yes** | Anthropic-side error |
| 529 | `overloaded_error` | **Yes** | API temporarily overloaded |

## Rate-limit headers (on 429 and normal responses)

| Header | Meaning |
|---|---|
| `retry-after` | Seconds to wait before retrying |
| `anthropic-ratelimit-requests-remaining` | Requests left this window |
| `anthropic-ratelimit-tokens-remaining` | Tokens left this window |
| `anthropic-ratelimit-requests-reset` | When the request window resets |

## Retrying 429 / 529 / 5xx with backoff

The SDKs retry automatically (default `max_retries=2`) with exponential backoff, honoring `retry-after`. Tune it:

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

### Manual backoff (raw HTTP)

```python
import os, time, random, httpx

def call_with_retry(body, max_attempts=5):
    headers = {
        "x-api-key": os.environ["ANTHROPIC_API_KEY"],
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    for attempt in range(max_attempts):
        r = httpx.post("https://api.anthropic.com/v1/messages",
                       headers=headers, json=body, timeout=60)
        if r.status_code < 400:
            return r.json()
        if r.status_code in (429, 500, 529):
            wait = float(r.headers.get("retry-after", 2 ** attempt))
            time.sleep(wait + random.random())  # jitter
            continue
        r.raise_for_status()  # non-retryable
    raise RuntimeError("exhausted retries")
```

## Typed exceptions in SDKs

Use the typed classes instead of string-matching messages.

| HTTP | Python | TypeScript |
|---|---|---|
| 400 | `BadRequestError` | `Anthropic.BadRequestError` |
| 401 | `AuthenticationError` | `Anthropic.AuthenticationError` |
| 403 | `PermissionDeniedError` | `Anthropic.PermissionDeniedError` |
| 404 | `NotFoundError` | `Anthropic.NotFoundError` |
| 429 | `RateLimitError` | `Anthropic.RateLimitError` |
| 5xx | `InternalServerError` | `Anthropic.InternalServerError` |
| 529 | `OverloadedError` | `Anthropic.OverloadedError` |
| any | `APIError` | `Anthropic.APIError` |

```python
import anthropic
try:
    resp = client.messages.create(...)
except anthropic.RateLimitError:
    ...  # back off
except anthropic.APIError as e:
    print(e.status, e.message)
```

## Common 400 fixes

| Mistake | Fix |
|---|---|
| Missing `max_tokens` | Always include it |
| Missing `anthropic-version` header | Add `anthropic-version: 2023-06-01` |
| First message is `assistant` | First must be `user` |
| `budget_tokens >= max_tokens` (old models) | Keep budget < max_tokens |
| Sampling params on Opus 4.8/4.7 | Remove `temperature`/`top_p`/`top_k` |

See also [05-production-patterns/02-rate-limits-and-retries.md](../05-production-patterns/02-rate-limits-and-retries.md).
