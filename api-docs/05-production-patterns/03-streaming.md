# Streaming in production

Streaming improves perceived latency and is **required** for large outputs (above ~16K tokens) to avoid HTTP timeouts. Here's how to run it reliably.

## When to stream

- Interactive UIs (chat) — show tokens as they arrive.
- Long outputs — anything with `max_tokens > ~16000`.
- Extended thinking — surface progress during long reasoning.

## Server-side: forward SSE to the client

See the full Express example in [03-code-examples/05-node-express-backend.md](../03-code-examples/05-node-express-backend.md). Key points:

```javascript
res.setHeader("Content-Type", "text/event-stream");
res.setHeader("Cache-Control", "no-cache");
res.setHeader("Connection", "keep-alive");

const stream = client.messages.stream({ model, max_tokens, messages });
stream.on("text", (delta) => res.write(`data: ${JSON.stringify({ delta })}\n\n`));
await stream.finalMessage();
res.write("data: [DONE]\n\n");
res.end();
```

## Get the assembled message

Always use `get_final_message()` (Python) / `finalMessage()` (TypeScript) to obtain the complete `Message` with `stop_reason` and `usage` — don't hand-roll event accumulation.

```python
with client.messages.stream(...) as stream:
    for text in stream.text_stream:
        emit(text)
    final = stream.get_final_message()
    log_usage(final.usage)
```

## Handle disconnects

- If the client disconnects, **abort the upstream stream** to stop billing for tokens nobody will read.

```javascript
req.on("close", () => stream.controller.abort());
```

- On the client, detect a dropped stream and either resume the conversation (resend) or show an error. There is no server-side replay — you can't resume mid-stream; restart the turn.

## Timeouts

Streaming sidesteps the single-response HTTP timeout, but set a sane **overall** deadline so a stuck stream doesn't hang forever:

```python
client = Anthropic(timeout=120.0)
```

For raw HTTP, remember `requests`/`httpx` timeouts are per-chunk read timeouts, not wall-clock — track elapsed time yourself for a hard deadline.

## Backpressure for web UIs

Buffer a few tokens before re-rendering to avoid thrashing the DOM:

```typescript
let buf = "";
stream.on("text", (delta) => {
  buf += delta;
  if (buf.length > 20) { render(buf); buf = ""; }
});
```

## Event types to watch

| Event | Use |
|---|---|
| `content_block_delta` (`text_delta`) | Render output |
| `content_block_delta` (`thinking_delta`) | Render thinking progress |
| `content_block_delta` (`input_json_delta`) | Tool input streaming |
| `message_delta` | Read `stop_reason` and usage |

Full reference: [02-api-reference/10-streaming.md](../02-api-reference/10-streaming.md).

## Streaming + tools

In agentic loops, stream each iteration's response, use `finalMessage()` to inspect `stop_reason`, execute tools, then stream the next iteration.
