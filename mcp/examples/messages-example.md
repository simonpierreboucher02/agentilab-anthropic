# Example — `anthropic_messages`

End-to-end examples of the main chat tool. **Every call here is billed** — set `max_tokens` tightly and prefer the cheapest model that works.

---

## 1. Minimal single-turn chat

Input:

```json
{
  "model": "claude-haiku-4-5",
  "max_tokens": 128,
  "messages": [
    { "role": "user", "content": "Give me a haiku about TypeScript." }
  ]
}
```

Output:

```json
{
  "id": "msg_01Aaa",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [
    { "type": "text", "text": "Types guard the unknown,\nred squiggles fade into green—\ncode compiles at last." }
  ],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 16, "output_tokens": 27 }
}
```

---

## 2. With a system prompt and temperature

Input:

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 300,
  "system": "You are a senior technical writer. Be concise and use active voice.",
  "temperature": 0.3,
  "messages": [
    { "role": "user", "content": "Explain what an idempotent HTTP request is." }
  ]
}
```

Output (abridged):

```json
{
  "id": "msg_01Bbb",
  "role": "assistant",
  "model": "claude-sonnet-4-6",
  "content": [{ "type": "text", "text": "An idempotent request produces the same result no matter how many times you send it..." }],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 41, "output_tokens": 88 }
}
```

---

## 3. Multi-turn conversation

Pass the full history each call (the API is stateless). Include prior assistant turns.

```json
{
  "model": "claude-haiku-4-5",
  "max_tokens": 200,
  "messages": [
    { "role": "user", "content": "My favorite number is 7." },
    { "role": "assistant", "content": "Got it — 7 it is." },
    { "role": "user", "content": "What did I say my favorite number was?" }
  ]
}
```

Output:

```json
{
  "id": "msg_01Ccc",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [{ "type": "text", "text": "You said your favorite number is 7." }],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 39, "output_tokens": 11 }
}
```

---

## 4. Prompt caching on a large system prompt

Cache stable context to cut cost on repeated calls.

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 400,
  "system": [
    { "type": "text",
      "text": "<very long, stable style guide and policy ... >",
      "cache_control": { "type": "ephemeral" } }
  ],
  "messages": [{ "role": "user", "content": "Draft a release note for v2.1." }]
}
```

On a cache hit the response shows savings:

```json
"usage": { "input_tokens": 120, "output_tokens": 210, "cache_read_input_tokens": 4300 }
```

---

## 5. Hitting the output cap

If generation reaches `max_tokens`, `stop_reason` is `max_tokens` and the text may be cut off:

```json
{ "stop_reason": "max_tokens", "usage": { "input_tokens": 30, "output_tokens": 128 } }
```

Raise `max_tokens` only as needed — it directly affects cost.

---

## Tips

- `max_tokens` is **required**; omitting it returns `400 invalid_request_error`.
- Lower `temperature` for deterministic/structured outputs.
- Estimate input cost first with `anthropic_count_tokens` for large prompts.
