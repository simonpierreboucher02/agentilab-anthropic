# Messages API concepts

To use `/v1/messages` well, you need four concepts: **roles**, **content blocks**, **stop_reason**, and **usage**.

## Roles

A conversation is an ordered array of messages, each with a `role`:

| Role | Who | Notes |
|---|---|---|
| `user` | You / the human | First message must be `user`. |
| `assistant` | Claude | Append Claude's replies here to continue a conversation. |

The optional top-level `system` field (separate from `messages`) sets instructions/persona for the whole conversation. Consecutive same-role messages are combined by the API. On current Opus/Sonnet 4.6+ models, a beta also allows `system`-role messages inside `messages` for mid-conversation operator instructions.

## Content blocks

A message's `content` is either a **plain string** (shorthand for a single text block) or an **array of content blocks**. Block types:

| Type | Direction | Purpose |
|---|---|---|
| `text` | both | Plain text. |
| `image` | input | Base64, URL, or uploaded-file image. |
| `document` | input | PDF / document (base64, URL, or file_id). |
| `tool_use` | output | Claude's request to call a tool (`id`, `name`, `input`). |
| `tool_result` | input | Your result for a tool call (`tool_use_id`, `content`). |
| `thinking` | output | Extended-thinking reasoning block. |

Example with mixed blocks:

```json
"content": [
  { "type": "text", "text": "What is in this image?" },
  { "type": "image", "source": { "type": "url", "url": "https://example.com/cat.jpg" } }
]
```

## stop_reason

The response's `stop_reason` tells you why Claude stopped:

| Value | Meaning | What to do |
|---|---|---|
| `end_turn` | Finished naturally | Done. |
| `max_tokens` | Hit your `max_tokens` cap | Output truncated — raise the cap or stream. |
| `stop_sequence` | Hit a custom stop sequence | Done. |
| `tool_use` | Wants to call a tool | Execute the tool, send a `tool_result`, continue. |
| `refusal` | Declined for safety | Surface to user; don't blind-retry. |
| `pause_turn` | Server-side tool loop paused | Re-send to resume (agentic flows). |

## usage

Every response carries a `usage` object for cost tracking:

```json
"usage": {
  "input_tokens": 25,
  "output_tokens": 130,
  "cache_creation_input_tokens": 0,
  "cache_read_input_tokens": 0
}
```

- `input_tokens` — uncached input billed at full price.
- `output_tokens` — generated tokens.
- `cache_creation_input_tokens` — tokens written to cache (~1.25× price).
- `cache_read_input_tokens` — tokens served from cache (~0.1× price).

Total prompt size = `input_tokens + cache_creation_input_tokens + cache_read_input_tokens`.

## Response shape (overview)

```json
{
  "id": "msg_01XFD...",
  "type": "message",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [{ "type": "text", "text": "Hello!" }],
  "stop_reason": "end_turn",
  "stop_sequence": null,
  "usage": { "input_tokens": 10, "output_tokens": 5 }
}
```

Full parameter and response reference: [02-api-reference/01-messages.md](../02-api-reference/01-messages.md).
