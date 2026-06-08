# Prompt caching

Prompt caching stores a **prefix** of your prompt so repeated requests that share that prefix are billed at ~0.1× input price for the cached portion. Ideal for large system prompts, long documents, big tool lists, and multi-turn chats.

## How it works

Caching is a **prefix match**. The cache key is the exact bytes of the rendered prompt up to each `cache_control` breakpoint. Render order is `tools` → `system` → `messages`. Any byte change before a breakpoint invalidates the cache from that point onward.

```mermaid
flowchart LR
    T[tools] --> S[system] --> M[messages]
    S -.cache_control here.-> C[(cache tools+system)]
```

## Marking a breakpoint

Add `cache_control` to a content block:

```json
"cache_control": { "type": "ephemeral" }            // 5-minute TTL (default)
"cache_control": { "type": "ephemeral", "ttl": "1h" } // 1-hour TTL
```

Up to **4** breakpoints per request. Place it on the **last stable block** (end of the shared prefix), not after volatile content.

## Python — cache a large system prompt

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

LARGE_CONTEXT = open("manual.txt").read()  # e.g. 50KB

resp = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    system=[
        {"type": "text", "text": LARGE_CONTEXT,
         "cache_control": {"type": "ephemeral"}},
    ],
    messages=[{"role": "user", "content": "Summarize section 3."}],
)
print(resp.usage.cache_creation_input_tokens)  # written this request (~1.25x)
print(resp.usage.cache_read_input_tokens)      # served from cache (~0.1x)
```

The first request writes the cache; subsequent requests within the TTL read it.

## TypeScript — automatic caching

The simplest option: top-level `cache_control` auto-caches the last cacheable block.

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const resp = await client.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  cache_control: { type: "ephemeral" },
  system: largeContext,
  messages: [{ role: "user", content: "Summarize the key points" }],
});
console.log(resp.usage.cache_read_input_tokens);
```

## curl

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-6",
    "max_tokens": 1024,
    "system": [{"type":"text","text":"<large stable context>","cache_control":{"type":"ephemeral"}}],
    "messages": [{"role":"user","content":"Question about the context"}]
  }'
```

## Minimum cacheable size

Prefixes below the model minimum silently won't cache (`cache_creation_input_tokens: 0`, no error):

| Model | Minimum |
|---|---|
| Opus 4.8 / 4.7 / 4.6, Haiku 4.5 | 4096 tokens |
| Sonnet 4.6 | 2048 tokens |

## Economics

- Cache **read**: ~0.1× input price.
- Cache **write**: ~1.25× (5-min TTL) or ~2× (1-h TTL).
- Break-even: ~2 requests for 5-min TTL, ~3 for 1-hour.

## Verifying hits

Check `usage.cache_read_input_tokens`. If it's zero across repeated identical-prefix requests, something is invalidating the prefix:

| Silent invalidator | Fix |
|---|---|
| `datetime.now()` / UUID in system prompt | Move to end of `messages`, or remove |
| Unsorted JSON (`json.dumps` without `sort_keys`) | Serialize deterministically |
| Changing the tool set per request | Keep tools stable & sorted |
| Switching models mid-conversation | Caches are model-scoped |

## TTL & multi-turn

For conversations, put the breakpoint on the last block of the latest turn so each request reuses the whole prior prefix. Re-warm before the TTL expires for bursty traffic, or use `ttl: "1h"`.

> Verification needed: confirm cache minimums, TTLs, and pricing at https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
