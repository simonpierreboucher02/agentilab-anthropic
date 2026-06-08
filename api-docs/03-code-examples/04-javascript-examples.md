# JavaScript (Node.js) examples

The same `@anthropic-ai/sdk` package works in plain JavaScript (CommonJS or ESM). Below are JS-flavored examples without TypeScript types.

```bash
npm install @anthropic-ai/sdk
```

## Basic message (ESM)

```javascript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const resp = await client.messages.create({
  model: "claude-haiku-4-5",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Hello from Node!" }],
});

console.log(resp.content[0].text);
```

## Basic message (CommonJS)

```javascript
const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic();

async function main() {
  const resp = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    messages: [{ role: "user", content: "Hello from CommonJS!" }],
  });
  console.log(resp.content[0].text);
}

main().catch(console.error);
```

## Streaming

```javascript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const stream = client.messages.stream({
  model: "claude-sonnet-4-6",
  max_tokens: 2048,
  messages: [{ role: "user", content: "Write a short story." }],
});

stream.on("text", (delta) => process.stdout.write(delta));
const final = await stream.finalMessage();
console.log("\nTokens:", final.usage.output_tokens);
```

## Tool use — manual loop

```javascript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const tools = [{
  name: "get_stock_price",
  description: "Get the latest stock price for a ticker symbol.",
  input_schema: {
    type: "object",
    properties: { ticker: { type: "string" } },
    required: ["ticker"],
  },
}];

function getStockPrice(ticker) {
  return `$${(Math.random() * 500).toFixed(2)} (${ticker})`;
}

let messages = [{ role: "user", content: "Price of AAPL?" }];

while (true) {
  const resp = await client.messages.create({
    model: "claude-sonnet-4-6", max_tokens: 512, tools, messages,
  });
  if (resp.stop_reason !== "tool_use") {
    const text = resp.content.find((b) => b.type === "text");
    console.log(text ? text.text : "");
    break;
  }
  messages.push({ role: "assistant", content: resp.content });
  const results = resp.content
    .filter((b) => b.type === "tool_use")
    .map((b) => ({
      type: "tool_result",
      tool_use_id: b.id,
      content: getStockPrice(b.input.ticker),
    }));
  messages.push({ role: "user", content: results });
}
```

## Raw HTTP with fetch (no SDK)

```javascript
const resp = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: {
    "x-api-key": process.env.ANTHROPIC_API_KEY,
    "anthropic-version": "2023-06-01",
    "content-type": "application/json",
  },
  body: JSON.stringify({
    model: "claude-haiku-4-5",
    max_tokens: 256,
    messages: [{ role: "user", content: "Hi via fetch" }],
  }),
});
const data = await resp.json();
console.log(data.content[0].text);
```

## Error handling

```javascript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

try {
  await client.messages.create({
    model: "claude-haiku-4-5", max_tokens: 256,
    messages: [{ role: "user", content: "Hi" }],
  });
} catch (err) {
  if (err instanceof Anthropic.RateLimitError) console.error("Rate limited");
  else if (err instanceof Anthropic.APIError) console.error(err.status, err.message);
  else throw err;
}
```

> Browser warning: never call the Anthropic API directly from browser JavaScript — it exposes your key. Always proxy through a backend. See [06-react-frontend-example.md](06-react-frontend-example.md) and [05-node-express-backend.md](05-node-express-backend.md).
