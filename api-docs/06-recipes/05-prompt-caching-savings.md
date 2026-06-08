# Recipe: prompt caching savings

Demonstrates measurable cost savings from caching a large shared context across multiple questions.

## The pattern

Put the big, stable context in `system` (or a leading message block) with a `cache_control` breakpoint. The first request writes the cache; subsequent requests with the **same prefix** read it at ~0.1× input price.

## Python — measure the savings

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

# A large, stable context (e.g. a policy manual). Must exceed the model's
# cache minimum (4096 tokens for Sonnet 4.6? -> 2048; Opus -> 4096).
LARGE_CONTEXT = open("policy_manual.txt").read()

QUESTIONS = [
    "What is the refund policy?",
    "How long is the warranty?",
    "Can I cancel a subscription mid-cycle?",
]

def ask(question):
    return client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=512,
        system=[
            {"type": "text", "text": LARGE_CONTEXT,
             "cache_control": {"type": "ephemeral"}},
        ],
        messages=[{"role": "user", "content": question}],
    )

for i, q in enumerate(QUESTIONS):
    resp = ask(q)
    u = resp.usage
    print(f"Q{i+1}: write={u.cache_creation_input_tokens} "
          f"read={u.cache_read_input_tokens} uncached={u.input_tokens}")
```

Expected pattern:

```
Q1: write=8000 read=0    uncached=12     # first call writes the cache
Q2: write=0    read=8000 uncached=12     # reads it
Q3: write=0    read=8000 uncached=12     # reads it
```

## Cost comparison

For a 8,000-token context queried 3 times, at input price `P` per token:

| Strategy | Approx input cost |
|---|---|
| No cache | 3 × 8000 × P = 24000P |
| Cache (5-min TTL) | 8000 × 1.25P (write) + 2 × 8000 × 0.1P (reads) = 11600P |

≈ **52% cheaper** for input tokens, and it grows with more queries.

```python
def input_cost(usage, price):
    return (usage.input_tokens * price
            + usage.cache_creation_input_tokens * price * 1.25
            + usage.cache_read_input_tokens * price * 0.10)
```

## TypeScript (automatic caching)

```typescript
import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";

const client = new Anthropic();
const ctx = fs.readFileSync("policy_manual.txt", "utf-8");

async function ask(q: string) {
  const r = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 512,
    cache_control: { type: "ephemeral" }, // auto-cache last cacheable block
    system: ctx,
    messages: [{ role: "user", content: q }],
  });
  console.log("read:", r.usage.cache_read_input_tokens);
  return r;
}

await ask("Refund policy?");
await ask("Warranty length?"); // reads cache
```

## Gotchas

- The context must exceed the model's **cache minimum** or it silently won't cache.
- Any byte change before the breakpoint (timestamp, reordered JSON) invalidates the cache — keep the prefix identical.
- TTL is 5 min by default; use `ttl: "1h"` for bursty traffic with gaps.
- Verify with `cache_read_input_tokens > 0`. If it's always 0, you have a silent invalidator — see [02-api-reference/05-prompt-caching.md](../02-api-reference/05-prompt-caching.md).
