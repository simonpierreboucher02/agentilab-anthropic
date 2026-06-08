# Models & pricing notes

> All pricing below is marked **Verification needed** — confirm current numbers at https://www.anthropic.com/pricing and model IDs at https://docs.anthropic.com/en/docs/about-claude/models before relying on them.

## Current models

| Model | Model ID | Context | Max output | Tier |
|---|---|---|---|---|
| Claude Opus 4.8 | `claude-opus-4-8` | 1M | 128K | Most capable |
| Claude Opus 4.7 | `claude-opus-4-7` | 1M | 128K | Most capable (prev gen) |
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | 1M | 64K | Balanced |
| Claude Haiku 4.5 | `claude-haiku-4-5` | 200K | 64K | Fast & cheap |

## Pricing per 1M tokens (Verification needed)

| Model | Input | Output |
|---|---|---|
| Claude Opus 4.8 | $5.00 | $25.00 |
| Claude Opus 4.7 | $5.00 | $25.00 |
| Claude Sonnet 4.6 | $3.00 | $15.00 |
| Claude Haiku 4.5 | $1.00 | $5.00 |

## Cache & batch modifiers (Verification needed)

| Modifier | Effect on input price |
|---|---|
| Cache write (5-min TTL) | ~1.25× |
| Cache write (1-h TTL) | ~2× |
| Cache read | ~0.1× |
| Message Batches | 0.5× (all tokens) |

## Model ID rules

- Use the **exact** alias strings above (dashes, no dots).
- **Do not** append date suffixes to aliases (use `claude-sonnet-4-6`, not `claude-sonnet-4-6-20251114`).
- Haiku has a dated full ID (`claude-haiku-4-5-20251001`) but the alias is preferred.

## Choosing a model

| Need | Pick |
|---|---|
| Hardest reasoning, long agents, coding | `claude-opus-4-8` |
| Most apps, balanced cost/quality | `claude-sonnet-4-6` |
| Cheap, fast, high volume | `claude-haiku-4-5` |

## Behavioral notes (current models)

- **Thinking:** Opus 4.8/4.7 support **adaptive thinking only** (`thinking: {type: "adaptive"}`); `budget_tokens` returns 400. Sonnet 4.6 also supports adaptive thinking.
- **Sampling params:** `temperature`/`top_p`/`top_k` are removed on Opus 4.8/4.7 (400 if sent); accepted on Sonnet 4.6 / Haiku 4.5.
- **Effort:** `output_config: {effort: "low"|"medium"|"high"|"max"}`; `max` is Opus-tier only.
- **Large output:** stream for `max_tokens > ~16000`.

## Legacy / deprecated

Older models (Opus 4.6/4.5/4.1, Sonnet 4.5, etc.) remain callable for a time but should be migrated to the current aliases. Retired models return 404. Verification needed: check the model lifecycle table at the official docs.

## Provider variants

- **Amazon Bedrock:** model IDs carry an `anthropic.` prefix (e.g. `anthropic.claude-opus-4-8`).
- **Google Vertex AI:** Vertex-specific naming and auth.
- **Claude Platform on AWS:** bare model IDs (no prefix), SigV4 auth, full parity.

> Verification needed: confirm everything on this page against https://docs.anthropic.com/en/docs/about-claude/models
