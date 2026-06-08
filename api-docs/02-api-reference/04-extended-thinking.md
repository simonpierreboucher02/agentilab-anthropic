# Extended thinking

Extended thinking lets Claude reason internally before producing its final answer — useful for math, planning, multi-step analysis, and hard agentic tasks. The reasoning is returned as `thinking` content blocks.

## Two modes

| Mode | Config | Models |
|---|---|---|
| **Adaptive** (recommended) | `thinking: {"type": "adaptive"}` | Opus 4.8 / 4.7 / 4.6, Sonnet 4.6 |
| **Manual budget** (legacy) | `thinking: {"type": "enabled", "budget_tokens": N}` | Older models only |

> On **Opus 4.8 / 4.7**, `thinking: {"type": "enabled", "budget_tokens": N}` returns **400** — adaptive is the only on-mode. Use `{"type": "adaptive"}`. On Opus 4.6 / Sonnet 4.6, the budget form still works but is deprecated; prefer adaptive.

With adaptive thinking, Claude decides *when* and *how much* to think. Control overall depth/cost with the **effort** parameter inside `output_config`:

```json
"thinking": { "type": "adaptive" },
"output_config": { "effort": "high" }
```

Effort levels: `low` | `medium` | `high` | `max` (`max` is Opus-tier only). Default is `high`.

## Python — adaptive

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

resp = client.messages.create(
    model="claude-opus-4-8",
    max_tokens=16000,
    thinking={"type": "adaptive"},
    output_config={"effort": "high"},
    messages=[{"role": "user", "content": "A train leaves at 3pm going 60mph... solve step by step."}],
)

for block in resp.content:
    if block.type == "thinking":
        print("[thinking]", block.thinking)
    elif block.type == "text":
        print("[answer]", block.text)
```

## TypeScript — adaptive

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const resp = await client.messages.create({
  model: "claude-opus-4-8",
  max_tokens: 16000,
  thinking: { type: "adaptive" },
  output_config: { effort: "high" },
  messages: [{ role: "user", content: "Solve this logic puzzle step by step..." }],
});

for (const block of resp.content) {
  if (block.type === "thinking") console.log("[thinking]", block.thinking);
  else if (block.type === "text") console.log("[answer]", block.text);
}
```

## Legacy budget mode (older models only)

```python
resp = client.messages.create(
    model="claude-sonnet-4-5",            # older model
    max_tokens=16000,
    thinking={"type": "enabled", "budget_tokens": 8000},  # must be < max_tokens, min 1024
    messages=[{"role": "user", "content": "..."}],
)
```

`budget_tokens` must be **less than** `max_tokens` (minimum 1024) or you get a 400.

## Showing thinking to users

On Opus 4.8 / 4.7, thinking blocks stream but their text is **omitted by default**. To show summarized reasoning:

```json
"thinking": { "type": "adaptive", "display": "summarized" }
```

(`display` defaults to `"omitted"`.)

## Cost note

Thinking tokens are billed as output tokens. Higher effort = more thinking = more cost and latency. Use `low`/`medium` for cost-sensitive paths and reserve `max` for the hardest problems. Give `max_tokens` headroom (e.g. 16K–64K) so thinking + answer aren't truncated; stream for large values.

## Streaming + thinking

When streaming, you'll receive `thinking_delta` events before `text_delta` events. See [10-streaming.md](10-streaming.md).

> Verification needed: confirm effort levels and `thinking.display` behavior at https://docs.anthropic.com/en/docs/build-with-claude/extended-thinking
