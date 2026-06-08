# TypeScript examples

Install the official SDK:

```bash
npm install @anthropic-ai/sdk
```

The client reads `ANTHROPIC_API_KEY` from `process.env` automatically.

## Basic message

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const resp = await client.messages.create({
  model: "claude-haiku-4-5",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Explain closures simply." }],
});

for (const block of resp.content) {
  if (block.type === "text") console.log(block.text);
}
```

## System prompt + typed multi-turn

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const messages: Anthropic.MessageParam[] = [
  { role: "user", content: "I'm learning TypeScript." },
  { role: "assistant", content: "Great — what topic?" },
  { role: "user", content: "How do generics work?" },
];

const resp = await client.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  system: "You are a concise TypeScript tutor.",
  messages,
});
console.log(resp.content[0].type === "text" ? resp.content[0].text : "");
```

## Streaming

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const stream = client.messages.stream({
  model: "claude-sonnet-4-6",
  max_tokens: 2048,
  messages: [{ role: "user", content: "Write a limerick." }],
});

stream.on("text", (delta) => process.stdout.write(delta));
const final = await stream.finalMessage();
console.log("\nTokens:", final.usage.output_tokens);
```

## Tool use with the SDK tool runner (beta)

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const client = new Anthropic();

const getWeather = betaZodTool({
  name: "get_weather",
  description: "Get current weather for a city.",
  inputSchema: z.object({ location: z.string() }),
  run: async ({ location }) => `68F and clear in ${location}`,
});

const final = await client.beta.messages.toolRunner({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  tools: [getWeather],
  messages: [{ role: "user", content: "Weather in Boston?" }],
});

console.log(final.content);
```

## Tool use — manual loop

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const tools: Anthropic.Tool[] = [{
  name: "add",
  description: "Add two numbers.",
  input_schema: {
    type: "object",
    properties: { a: { type: "number" }, b: { type: "number" } },
    required: ["a", "b"],
  },
}];

const add = (a: number, b: number) => String(a + b);

let messages: Anthropic.MessageParam[] = [
  { role: "user", content: "What is 17 + 25?" },
];

while (true) {
  const resp = await client.messages.create({
    model: "claude-sonnet-4-6", max_tokens: 512, tools, messages,
  });
  if (resp.stop_reason !== "tool_use") {
    for (const b of resp.content) if (b.type === "text") console.log(b.text);
    break;
  }
  messages.push({ role: "assistant", content: resp.content });
  const results: Anthropic.ToolResultBlockParam[] = [];
  for (const b of resp.content) {
    if (b.type === "tool_use") {
      const { a, b: bb } = b.input as { a: number; b: number };
      results.push({ type: "tool_result", tool_use_id: b.id, content: add(a, bb) });
    }
  }
  messages.push({ role: "user", content: results });
}
```

## Raw HTTP (fetch) — no SDK

```typescript
const resp = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: {
    "x-api-key": process.env.ANTHROPIC_API_KEY!,
    "anthropic-version": "2023-06-01",
    "content-type": "application/json",
  },
  body: JSON.stringify({
    model: "claude-haiku-4-5",
    max_tokens: 256,
    messages: [{ role: "user", content: "Hello via fetch" }],
  }),
});
if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
const data = await resp.json();
console.log(data.content[0].text);
```

## Error handling

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

try {
  await client.messages.create({
    model: "claude-haiku-4-5", max_tokens: 256,
    messages: [{ role: "user", content: "Hi" }],
  });
} catch (err) {
  if (err instanceof Anthropic.RateLimitError) console.error("Rate limited");
  else if (err instanceof Anthropic.AuthenticationError) console.error("Bad key");
  else if (err instanceof Anthropic.APIError) console.error(err.status, err.message);
  else throw err;
}
```
