---
title: Messages API
featured: true
---

# Messages API — `POST /v1/messages`

The core endpoint. Send a conversation, get Claude's next message. All advanced features (tools, vision, thinking, caching, streaming) are parameters of this one call.

```
POST https://api.anthropic.com/v1/messages
```

## Request parameters

| Field | Type | Required | Description |
|---|---|---|---|
| `model` | string | **yes** | Model ID, e.g. `claude-haiku-4-5`. |
| `max_tokens` | integer | **yes** | Max tokens to generate. Caps output cost; hitting it truncates output (`stop_reason: max_tokens`). |
| `messages` | array | **yes** | Conversation turns. First must be `user`. |
| `system` | string or array | no | System prompt (persona/instructions). |
| `temperature` | number | no | 0.0–1.0 randomness. Not all models accept it (see note). |
| `top_p` | number | no | Nucleus sampling. Use either `temperature` or `top_p`. |
| `top_k` | integer | no | Sample from top-K tokens. |
| `stop_sequences` | array of strings | no | Custom strings that stop generation. |
| `tools` | array | no | Tool definitions Claude may call. |
| `tool_choice` | object | no | `auto` / `any` / `tool` / `none`. |
| `thinking` | object | no | Extended/adaptive thinking config. |
| `stream` | boolean | no | If true, stream SSE events. |
| `metadata` | object | no | `{ "user_id": "..." }` for abuse tracking. |

> **Model note:** On Opus 4.8 / 4.7, sampling parameters (`temperature`, `top_p`, `top_k`) are removed and return 400; steer behavior via prompting. They are accepted on Sonnet 4.6 and Haiku 4.5. Always check the model's capabilities. (Verification needed: https://docs.anthropic.com/en/api)

### `messages` structure

Each element: `{ "role": "user" | "assistant", "content": string | ContentBlock[] }`.

### Content block types (input)

| Type | Shape |
|---|---|
| text | `{ "type": "text", "text": "..." }` |
| image (base64) | `{ "type": "image", "source": { "type": "base64", "media_type": "image/png", "data": "<b64>" } }` |
| image (url) | `{ "type": "image", "source": { "type": "url", "url": "https://..." } }` |
| image (file) | `{ "type": "image", "source": { "type": "file", "file_id": "file_..." } }` |
| document (PDF) | `{ "type": "document", "source": { "type": "base64", "media_type": "application/pdf", "data": "<b64>" } }` |
| tool_result | `{ "type": "tool_result", "tool_use_id": "toolu_...", "content": "..." }` |

Add `"cache_control": { "type": "ephemeral" }` to any block to cache the prefix up to it.

## Response schema

```json
{
  "id": "msg_01XFDUDYJgAACzvnptvVoYEL",
  "type": "message",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [
    { "type": "text", "text": "Hi! How can I help?" }
  ],
  "stop_reason": "end_turn",
  "stop_sequence": null,
  "usage": {
    "input_tokens": 12,
    "output_tokens": 8,
    "cache_creation_input_tokens": 0,
    "cache_read_input_tokens": 0
  }
}
```

### Content block types (output)

| Type | Fields |
|---|---|
| `text` | `text` |
| `tool_use` | `id`, `name`, `input` (object) |
| `thinking` | `thinking` (string) |

### `stop_reason` values

`end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `refusal`, `pause_turn`.

## Examples

### System prompt + multi-turn (Python)

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

resp = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    system="You are a terse assistant. Answer in one sentence.",
    messages=[
        {"role": "user", "content": "What is the capital of France?"},
        {"role": "assistant", "content": "Paris."},
        {"role": "user", "content": "And of Japan?"},
    ],
)
print(resp.content[0].text)
```

### System prompt + multi-turn (TypeScript)

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const resp = await client.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  system: "You are a terse assistant. Answer in one sentence.",
  messages: [
    { role: "user", content: "What is the capital of France?" },
    { role: "assistant", content: "Paris." },
    { role: "user", content: "And of Japan?" },
  ],
});
console.log(resp.content[0].type === "text" ? resp.content[0].text : "");
```

### Continuing a conversation

Append Claude's reply, then the next user turn, and resend everything:

```python
messages = [{"role": "user", "content": "My name is Sam."}]
resp = client.messages.create(model="claude-haiku-4-5", max_tokens=256, messages=messages)

messages.append({"role": "assistant", "content": resp.content})
messages.append({"role": "user", "content": "What's my name?"})

resp2 = client.messages.create(model="claude-haiku-4-5", max_tokens=256, messages=messages)
print(resp2.content[0].text)  # -> "Sam"
```

### curl

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-6",
    "max_tokens": 1024,
    "system": "You are a terse assistant.",
    "messages": [{"role": "user", "content": "Capital of Japan?"}]
  }'
```

## Streaming

Set `"stream": true` (curl) or use `client.messages.stream(...)` (SDKs) to receive Server-Sent Events as tokens arrive. Required for very large outputs. See [10-streaming.md](10-streaming.md).

## Errors

Non-2xx responses return `{ "type": "error", "error": { "type", "message" }, "request_id" }`. See [11-errors-and-rate-limits.md](11-errors-and-rate-limits.md).
