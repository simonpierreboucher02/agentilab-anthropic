# Cost control

Token cost is the main operating expense of a Claude app. Here's how to keep it down without hurting quality.

## 1. Pick the right model tier

| Task | Model |
|---|---|
| Classification, simple chat, extraction at scale | `claude-haiku-4-5` |
| General apps, balanced quality/cost | `claude-sonnet-4-6` |
| Hardest reasoning, long agents, coding | `claude-opus-4-8` |

Don't default to Opus for everything. Route by difficulty: try Haiku/Sonnet first, escalate only when needed.

## 2. Set `max_tokens` deliberately

Output tokens cost 3–5× input. `max_tokens` caps that cost.

| Use case | Suggested `max_tokens` |
|---|---|
| Classification / short label | 64–256 |
| Normal answers | 1024 |
| Long generation | 4096–16000 (stream above ~16K) |

Too low truncates output (`stop_reason: max_tokens`) and forces a retry — tune to the real need.

## 3. Prompt caching (~90% off repeated context)

Cache stable prefixes (system prompt, big documents, tool lists). Cache reads cost ~0.1× input price.

```python
system=[{"type": "text", "text": LARGE_CONTEXT, "cache_control": {"type": "ephemeral"}}]
```

Break-even is ~2 requests (5-min TTL). See [02-api-reference/05-prompt-caching.md](../02-api-reference/05-prompt-caching.md).

## 4. Message Batches (50% off)

For anything not latency-sensitive — evals, bulk classification, dataset gen — use the Batches API at half price.

```python
client.messages.batches.create(requests=[...])
```

See [02-api-reference/08-message-batches.md](../02-api-reference/08-message-batches.md).

## 5. Count tokens before sending

```python
count = client.messages.count_tokens(model="claude-sonnet-4-6", messages=msgs)
```

Estimate cost and catch oversized prompts before paying.

## 6. Trim context

- Don't resend giant histories — summarize or window old turns.
- Retrieve tightly in RAG (fewer chunks).
- Drop stale tool results in long agent loops.

## Cost formula

```python
def cost(usage, in_price, out_price):
    return (usage.input_tokens * in_price
            + usage.cache_creation_input_tokens * in_price * 1.25
            + usage.cache_read_input_tokens * in_price * 0.10
            + usage.output_tokens * out_price) / 1e6
```

## Layering the savings

```mermaid
flowchart TD
    A[Request] --> B{Latency sensitive?}
    B -->|No| Batch[Batches: 50% off]
    B -->|Yes| C{Repeated context?}
    C -->|Yes| Cache[Prompt caching: ~90% off prefix]
    C -->|No| D[Right model + tuned max_tokens]
```

Combine them: a cached prompt run via Batches gets both discounts on the relevant portions.

> Verification needed: confirm current pricing and discount rates at https://www.anthropic.com/pricing
