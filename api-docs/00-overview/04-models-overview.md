# Models overview

Claude models come in three tiers — **Opus** (most capable), **Sonnet** (balanced), and **Haiku** (fast & cheap). Pick the smallest tier that meets your quality bar; you can always escalate.

## Current models

| Model | Model ID | Context window | Max output | Tier / use |
|---|---|---|---|---|
| Claude Opus 4.8 | `claude-opus-4-8` | 1M | 128K | Most capable; long-horizon agents, hardest reasoning |
| Claude Opus 4.7 | `claude-opus-4-7` | 1M | 128K | Previous-gen Opus; highly capable |
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | 1M | 64K | Best speed/intelligence balance |
| Claude Haiku 4.5 | `claude-haiku-4-5` | 200K | 64K | Fastest, cheapest; simple/high-volume tasks |

Use **`claude-haiku-4-5`** as a cheap default in examples and for high-volume work.

> Always use the exact model ID strings above. Do not append date suffixes to the aliases.

## Choosing a tier

```mermaid
flowchart TD
    Start[Pick a model] --> Q1{Hard multi-step<br/>reasoning or<br/>long-horizon agent?}
    Q1 -->|Yes| Opus[claude-opus-4-8]
    Q1 -->|No| Q2{Need strong quality<br/>at lower cost?}
    Q2 -->|Yes| Sonnet[claude-sonnet-4-6]
    Q2 -->|No| Haiku[claude-haiku-4-5]
```

| If you need... | Use |
|---|---|
| Maximum reasoning, coding, agents | `claude-opus-4-8` |
| Balanced quality & cost, most apps | `claude-sonnet-4-6` |
| Cheap, fast, simple tasks at scale | `claude-haiku-4-5` |

## Context windows & output limits

- **Context window** is the maximum *input + output* tokens the model can handle. Opus/Sonnet 4.x offer up to **1M tokens**; Haiku 4.5 offers **200K**.
- **Max output** is the largest `max_tokens` you can request. For large outputs (above ~16K) you must **stream** the response to avoid HTTP timeouts.

## Pricing (per 1M tokens)

> Verification needed: confirm exact prices with https://docs.anthropic.com/en/docs/about-claude/models and https://www.anthropic.com/pricing

| Model | Input $/1M | Output $/1M |
|---|---|---|
| Claude Opus 4.8 | $5.00 | $25.00 |
| Claude Opus 4.7 | $5.00 | $25.00 |
| Claude Sonnet 4.6 | $3.00 | $15.00 |
| Claude Haiku 4.5 | $1.00 | $5.00 |

Prompt-cache reads cost ~0.1× input price; cache writes ~1.25× (5-min TTL). Message Batches are 50% off. See [05-production-patterns/01-cost-control.md](../05-production-patterns/01-cost-control.md).

## Discovering capabilities programmatically

Query the Models API for live context windows and feature support instead of hardcoding:

```bash
curl https://api.anthropic.com/v1/models/claude-opus-4-8 \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01"
```

See [02-api-reference/07-models.md](../02-api-reference/07-models.md).
