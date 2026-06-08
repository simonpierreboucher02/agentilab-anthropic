---
title: Tool use (function calling)
featured: true
---

# Tool use (function calling)

Tool use lets Claude call **your** functions. You describe each tool with a JSON Schema; Claude decides when to call one and returns a `tool_use` block; your code runs it and feeds the result back; Claude continues. This is the foundation of agents.

## The loop

```mermaid
sequenceDiagram
    participant App
    participant Claude
    App->>Claude: messages + tools
    Claude-->>App: stop_reason=tool_use (tool_use block)
    App->>App: execute tool(name, input)
    App->>Claude: append assistant turn + tool_result
    Claude-->>App: stop_reason=end_turn (final text)
```

## Defining a tool

```json
{
  "name": "get_weather",
  "description": "Get the current weather for a city. Call this when the user asks about current weather or temperature.",
  "input_schema": {
    "type": "object",
    "properties": {
      "location": { "type": "string", "description": "City and state, e.g. San Francisco, CA" },
      "unit": { "type": "string", "enum": ["celsius", "fahrenheit"] }
    },
    "required": ["location"]
  }
}
```

Tips: clear names, **descriptions that say *when* to call** (not just what it does), `enum` for fixed values, mark only truly-required params.

## `tool_choice`

| Value | Behavior |
|---|---|
| `{"type": "auto"}` | Claude decides (default). |
| `{"type": "any"}` | Must call some tool. |
| `{"type": "tool", "name": "get_weather"}` | Must call this tool. |
| `{"type": "none"}` | No tools. |

Add `"disable_parallel_tool_use": true` to force at most one tool per turn.

## Full loop — Python (manual)

```python
import os, json
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

tools = [{
    "name": "get_weather",
    "description": "Get current weather for a city.",
    "input_schema": {
        "type": "object",
        "properties": {"location": {"type": "string"}},
        "required": ["location"],
    },
}]

def get_weather(location):
    return f"72F and sunny in {location}"  # your real implementation

messages = [{"role": "user", "content": "What's the weather in Paris?"}]

while True:
    resp = client.messages.create(
        model="claude-sonnet-4-6", max_tokens=1024, tools=tools, messages=messages,
    )
    if resp.stop_reason != "tool_use":
        # Final answer
        print(next(b.text for b in resp.content if b.type == "text"))
        break

    # Append Claude's full content (preserves tool_use blocks)
    messages.append({"role": "assistant", "content": resp.content})

    results = []
    for block in resp.content:
        if block.type == "tool_use":
            output = get_weather(**block.input)
            results.append({
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": output,
            })
    messages.append({"role": "user", "content": results})
```

## Full loop — TypeScript (manual)

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const tools: Anthropic.Tool[] = [{
  name: "get_weather",
  description: "Get current weather for a city.",
  input_schema: {
    type: "object",
    properties: { location: { type: "string" } },
    required: ["location"],
  },
}];

const getWeather = (location: string) => `72F and sunny in ${location}`;

let messages: Anthropic.MessageParam[] = [
  { role: "user", content: "What's the weather in Paris?" },
];

while (true) {
  const resp = await client.messages.create({
    model: "claude-sonnet-4-6", max_tokens: 1024, tools, messages,
  });

  if (resp.stop_reason !== "tool_use") {
    for (const b of resp.content) if (b.type === "text") console.log(b.text);
    break;
  }

  messages.push({ role: "assistant", content: resp.content });

  const results: Anthropic.ToolResultBlockParam[] = [];
  for (const b of resp.content) {
    if (b.type === "tool_use") {
      const input = b.input as { location: string };
      results.push({
        type: "tool_result",
        tool_use_id: b.id,
        content: getWeather(input.location),
      });
    }
  }
  messages.push({ role: "user", content: results });
}
```

## curl (single round trip)

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-6",
    "max_tokens": 1024,
    "tools": [{
      "name": "get_weather",
      "description": "Get current weather for a city.",
      "input_schema": {"type":"object","properties":{"location":{"type":"string"}},"required":["location"]}
    }],
    "messages": [{"role":"user","content":"Weather in Paris?"}]
  }'
```

You'll get back a `tool_use` block; send a second request with the `tool_result` to get the final answer.

## Parallel tool calls

Claude may emit **multiple** `tool_use` blocks in one response. Execute them all and return **all** `tool_result` blocks in a single `user` message before continuing.

## Error results

If a tool fails, return the result with `"is_error": true`:

```json
{ "type": "tool_result", "tool_use_id": "toolu_...", "content": "API timeout", "is_error": true }
```

Claude will acknowledge and adapt.

## SDK tool runners

Both SDKs have beta **tool runners** that automate the loop (execute tools and re-call the API for you). See [03-code-examples/02-python-examples.md](../03-code-examples/02-python-examples.md) and the TypeScript SDK docs. For human-in-the-loop approval or custom logging, use the manual loop above.

## Forcing JSON output

Define one tool with your target schema and set `tool_choice` to require it — Claude's `tool_use.input` is your structured result. See [06-recipes/03-structured-extraction.md](../06-recipes/03-structured-extraction.md).

> Always parse `tool_use.input` as a JSON object — never string-match the raw serialized input.
