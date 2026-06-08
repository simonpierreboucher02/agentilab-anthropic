# Streaming (SSE)

Set `"stream": true` to receive the response incrementally as **Server-Sent Events** (SSE). Streaming gives lower time-to-first-token, lets you render output live, and is **required** for large outputs (above ~16K tokens) to avoid HTTP timeouts.

## SSE event types

| Event | When | Contains |
|---|---|---|
| `message_start` | once at start | message metadata, initial usage |
| `content_block_start` | each block begins | block type (`text`, `tool_use`, `thinking`) |
| `content_block_delta` | per chunk | `text_delta`, `input_json_delta`, or `thinking_delta` |
| `content_block_stop` | each block ends | — |
| `message_delta` | near end | `stop_reason`, cumulative `usage` |
| `message_stop` | once at end | — |
| `ping` | periodically | keep-alive |

## Python

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

with client.messages.stream(
    model="claude-sonnet-4-6",
    max_tokens=2048,
    messages=[{"role": "user", "content": "Write a haiku about the sea."}],
) as stream:
    for text in stream.text_stream:   # convenience: yields text deltas
        print(text, end="", flush=True)
    final = stream.get_final_message()
print("\nTokens:", final.usage.output_tokens)
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const stream = client.messages.stream({
  model: "claude-sonnet-4-6",
  max_tokens: 2048,
  messages: [{ role: "user", content: "Write a haiku about the sea." }],
});

stream.on("text", (delta) => process.stdout.write(delta));

const final = await stream.finalMessage();
console.log("\nTokens:", final.usage.output_tokens);
```

## Handling event types manually (TypeScript)

```typescript
for await (const event of stream) {
  if (event.type === "content_block_delta") {
    if (event.delta.type === "text_delta") process.stdout.write(event.delta.text);
    if (event.delta.type === "thinking_delta") process.stdout.write(event.delta.thinking);
  }
  if (event.type === "message_delta") {
    // event.delta.stop_reason, event.usage
  }
}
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
    "stream": true,
    "messages": [{"role": "user", "content": "Count to five slowly."}]
  }'
```

Raw SSE output:

```
event: message_start
data: {"type":"message_start","message":{"id":"msg_...","usage":{"input_tokens":10}}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"One"}}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":12}}

event: message_stop
data: {"type":"message_stop"}
```

## Best practices

1. Always flush output as deltas arrive.
2. Use `get_final_message()` / `finalMessage()` to get the assembled `Message` (don't hand-roll completion handling).
3. Track usage from `message_delta` / the final message.
4. For web UIs, buffer a few tokens before rendering to reduce DOM churn.
5. Stream anything with `max_tokens > ~16000`.
6. For agentic loops with streaming, stream each iteration and use `finalMessage()` to inspect `stop_reason` and tool-use blocks.

> Verification needed: confirm event schema at https://docs.anthropic.com/en/docs/build-with-claude/streaming
