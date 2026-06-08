# Example — Tool Use (`tool_use` / `tool_result` loop)

A complete tool-use round trip via `anthropic_messages`. Tool use lets Claude call functions you implement, then incorporate the results.

> **Cost note.** Each turn of the loop is a separate billed call. Keep `max_tokens` tight and use the cheapest capable model.

---

## Step 1 — Define tools and send the user message

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 512,
  "tools": [
    {
      "name": "get_weather",
      "description": "Get the current weather for a city.",
      "input_schema": {
        "type": "object",
        "properties": {
          "city": { "type": "string", "description": "City name, e.g. Paris" }
        },
        "required": ["city"]
      }
    }
  ],
  "tool_choice": { "type": "auto" },
  "messages": [
    { "role": "user", "content": "What's the weather in Paris right now?" }
  ]
}
```

---

## Step 2 — Claude responds with a `tool_use` block

```json
{
  "id": "msg_01Ddd",
  "role": "assistant",
  "model": "claude-sonnet-4-6",
  "content": [
    { "type": "text", "text": "Let me check that." },
    {
      "type": "tool_use",
      "id": "toolu_01EEE",
      "name": "get_weather",
      "input": { "city": "Paris" }
    }
  ],
  "stop_reason": "tool_use",
  "usage": { "input_tokens": 92, "output_tokens": 40 }
}
```

`stop_reason` is `tool_use`. **Validate `input`** before executing.

---

## Step 3 — Execute the tool yourself

Your code runs `get_weather("Paris")` and gets, say, `{ "tempC": 17, "condition": "cloudy" }`.

---

## Step 4 — Return the result via a `tool_result` block

Append the assistant's `tool_use` turn, then a `user` turn with a matching `tool_result` (note `tool_use_id`):

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 512,
  "tools": [ /* same tools as Step 1 */ ],
  "messages": [
    { "role": "user", "content": "What's the weather in Paris right now?" },
    {
      "role": "assistant",
      "content": [
        { "type": "text", "text": "Let me check that." },
        { "type": "tool_use", "id": "toolu_01EEE", "name": "get_weather", "input": { "city": "Paris" } }
      ]
    },
    {
      "role": "user",
      "content": [
        {
          "type": "tool_result",
          "tool_use_id": "toolu_01EEE",
          "content": "{\"tempC\": 17, \"condition\": \"cloudy\"}"
        }
      ]
    }
  ]
}
```

---

## Step 5 — Claude returns the final answer

```json
{
  "id": "msg_01Fff",
  "role": "assistant",
  "model": "claude-sonnet-4-6",
  "content": [{ "type": "text", "text": "It's currently 17 degrees C and cloudy in Paris." }],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 150, "output_tokens": 18 }
}
```

`stop_reason` is `end_turn` — the loop is complete.

---

## Forcing a tool (structured output)

To make Claude always call a specific tool (useful for structured/JSON output), set:

```json
{ "tool_choice": { "type": "tool", "name": "get_weather" } }
```

Or `{ "type": "any" }` to force *some* tool. This is the recommended way to get reliable structured data.

---

## Edge cases

- **Multiple `tool_use` blocks** in one turn: execute all, return one `tool_result` per `tool_use_id`.
- **Tool error:** return a `tool_result` with `"is_error": true` and an error message so Claude can recover.
- **Validate inputs** — treat `tool_use.input` as untrusted (see [../docs/04-security.md](../docs/04-security.md)).
