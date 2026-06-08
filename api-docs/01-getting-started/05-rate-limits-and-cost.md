# Rate limits & cost

## How billing works

You pay per **token**, separately for input and output. Roughly 1 token ≈ 4 characters of English (~0.75 words). Cost = (input tokens × input price) + (output tokens × output price), per model.

```
cost ≈ (input_tokens / 1e6) * input_price
     + (output_tokens / 1e6) * output_price
```

Pricing per million tokens (Verification needed — confirm at https://www.anthropic.com/pricing):

| Model | Input $/1M | Output $/1M |
|---|---|---|
| Claude Opus 4.8 | $5.00 | $25.00 |
| Claude Sonnet 4.6 | $3.00 | $15.00 |
| Claude Haiku 4.5 | $1.00 | $5.00 |

## Rate limits

Limits are enforced per organization and scale with your **usage tier**. The common dimensions:

| Limit | Meaning |
|---|---|
| RPM | Requests per minute |
| ITPM | Input tokens per minute |
| OTPM | Output tokens per minute |
| TPD | Tokens per day (some tiers) |

Higher tiers (reached by cumulative spend over time) raise these limits. Exact numbers depend on your tier and model — check the Console.

> Verification needed: confirm current tier limits at https://docs.anthropic.com/en/api/rate-limits

## When you hit a limit

A `429 rate_limit_error` is returned with helpful headers:

| Header | Meaning |
|---|---|
| `retry-after` | Seconds to wait before retrying |
| `anthropic-ratelimit-requests-remaining` | Remaining requests this window |
| `anthropic-ratelimit-tokens-remaining` | Remaining tokens this window |

The SDKs automatically retry `429` and `5xx`/`529` with exponential backoff (default `max_retries=2`). See [05-production-patterns/02-rate-limits-and-retries.md](../05-production-patterns/02-rate-limits-and-retries.md).

## Five ways to cut cost

1. **Set `max_tokens` deliberately** — caps output, the most expensive part.
2. **Use the cheapest viable model** — Haiku for simple tasks.
3. **Prompt caching** — reuse large context at ~0.1× input price. [Guide](../02-api-reference/05-prompt-caching.md)
4. **Message Batches** — 50% off for async work. [Guide](../02-api-reference/08-message-batches.md)
5. **Count tokens first** — estimate before sending. [Guide](../02-api-reference/06-count-tokens.md)

## Estimating before you send

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

count = client.messages.count_tokens(
    model="claude-haiku-4-5",
    messages=[{"role": "user", "content": "How many tokens is this?"}],
)
print("Input tokens:", count.input_tokens)
```
