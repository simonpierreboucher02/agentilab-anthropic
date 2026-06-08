# 06 — Agent Usage

How an agent should use the Anthropic MCP tools effectively, correctly, and **cost-consciously**.

---

## Model selection by cost vs. quality

Pick the **cheapest model that meets the quality bar**. Default to Haiku; escalate only when needed.

| Model | Tier | Use for | Relative cost |
|-------|------|---------|---------------|
| `claude-opus-4-8` | Most capable | Hard reasoning, complex multi-step agents, deep coding, nuanced analysis | $$$ |
| `claude-opus-4-7` | Very capable | Previous Opus; strong reasoning | $$$ |
| `claude-sonnet-4-6` | Balanced | Most production work — good quality at moderate cost | $$ |
| `claude-haiku-4-5` | Fast / cheap (**default**) | Classification, extraction, routing, short chats, high volume | $ |

> Verification needed: confirm current model IDs and pricing with https://docs.anthropic.com/en/docs/about-claude/models

---

## Always set `max_tokens`

`max_tokens` is **required** and is your primary cost cap on output. Set it to the smallest value that fits the expected answer. A runaway `max_tokens` is the most common way to overspend.

---

## The tool-use loop

```mermaid
sequenceDiagram
    participant A as Agent
    participant M as anthropic_messages
    participant T as Your tool

    A->>M: messages + tools (tool_choice: auto)
    M-->>A: content [tool_use {id, name, input}], stop_reason: tool_use
    A->>T: execute tool with validated input
    T-->>A: result data
    A->>M: append assistant(tool_use) + user(tool_result for id)
    M-->>A: content [text], stop_reason: end_turn
    A->>A: deliver final answer
```

Steps:
1. Call `anthropic_messages` with `tools` defined and `tool_choice: { "type": "auto" }`.
2. If `stop_reason` is `tool_use`, find the `tool_use` block(s). **Validate the `input`.**
3. Execute the tool yourself; capture the result.
4. Append the assistant turn (with the `tool_use`) and a `user` turn containing a `tool_result` block referencing the `tool_use_id`.
5. Call again. Repeat until `stop_reason` is `end_turn`.

See [../examples/tool-use-example.md](../examples/tool-use-example.md).

---

## Vision

Send image content blocks inside a user message:

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 512,
  "messages": [{
    "role": "user",
    "content": [
      { "type": "text", "text": "What is in this image?" },
      { "type": "image", "source": { "type": "base64", "media_type": "image/png", "data": "<BASE64>" } }
    ]
  }]
}
```

Images consume input tokens proportional to size — downscale before sending to save cost.

---

## Documents (PDF)

Send a `document` content block (PDF). Large documents are token-heavy; consider prompt caching or batches.

```json
{ "type": "document",
  "source": { "type": "base64", "media_type": "application/pdf", "data": "<BASE64_PDF>" } }
```

---

## Extended thinking

Enable for hard reasoning tasks. It adds `thinking` content and costs more tokens — use it deliberately.

```json
{
  "model": "claude-opus-4-8",
  "max_tokens": 4096,
  "thinking": { "type": "enabled", "budget_tokens": 2048 },
  "messages": [{ "role": "user", "content": "Prove that ..." }]
}
```

Use `thinking` only when a task genuinely benefits; for simple tasks it wastes money.

---

## Prompt caching

Mark large, stable context (system prompt, long document, tool definitions) with `cache_control` so repeated calls read from cache at a large discount:

```json
{
  "system": [
    { "type": "text", "text": "<long, stable instructions>",
      "cache_control": { "type": "ephemeral" } }
  ]
}
```

Watch `usage.cache_read_input_tokens` to confirm cache hits. See [07-production-deployment.md](07-production-deployment.md).

---

## Always cite usage tokens

Every response includes `usage`:

```json
"usage": { "input_tokens": 1820, "output_tokens": 240, "cache_read_input_tokens": 1600 }
```

Track these to monitor cost. A high `cache_read_input_tokens` relative to `input_tokens` means caching is working.

---

## Agent decision flow

```mermaid
flowchart TD
    Start([Task]) --> Q1{Simple / high volume?}
    Q1 -- Yes --> Haiku[Use Haiku]
    Q1 -- No --> Q2{Hard reasoning / coding?}
    Q2 -- Yes --> Opus[Use Opus + maybe thinking]
    Q2 -- No --> Sonnet[Use Sonnet]
    Haiku --> Cap[Set tight max_tokens]
    Sonnet --> Cap
    Opus --> Cap
    Cap --> Cache{Repeated large context?}
    Cache -- Yes --> AddCache[Add cache_control]
    Cache -- No --> Send[Call anthropic_messages]
    AddCache --> Send
    Send --> Usage[Record usage tokens]
```
