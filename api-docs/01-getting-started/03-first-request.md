# Your first request

Three ways to make the same call. Each reads the key from the environment.

## curl

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-haiku-4-5",
    "max_tokens": 1024,
    "messages": [
      {"role": "user", "content": "Explain what an API is in one sentence."}
    ]
  }'
```

Response (trimmed):

```json
{
  "id": "msg_01ABC...",
  "type": "message",
  "role": "assistant",
  "model": "claude-haiku-4-5",
  "content": [{ "type": "text", "text": "An API is a defined interface..." }],
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 16, "output_tokens": 22 }
}
```

## Python SDK

```bash
pip install anthropic
```

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

message = client.messages.create(
    model="claude-haiku-4-5",
    max_tokens=1024,
    messages=[
        {"role": "user", "content": "Explain what an API is in one sentence."}
    ],
)

# content is a list of blocks; grab the text
print(message.content[0].text)
print("Tokens:", message.usage.input_tokens, "->", message.usage.output_tokens)
```

## TypeScript SDK

```bash
npm install @anthropic-ai/sdk
```

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const message = await client.messages.create({
  model: "claude-haiku-4-5",
  max_tokens: 1024,
  messages: [
    { role: "user", content: "Explain what an API is in one sentence." },
  ],
});

for (const block of message.content) {
  if (block.type === "text") console.log(block.text);
}
console.log("Tokens:", message.usage.input_tokens, "->", message.usage.output_tokens);
```

## Required fields recap

| Field | Required? | Notes |
|---|---|---|
| `model` | yes | A valid model ID. |
| `max_tokens` | **yes** | Max tokens to generate. Caps output cost. |
| `messages` | yes | Non-empty; first message `user`. |

## Next steps

- Add a system prompt and multi-turn history → [00-overview/05-messages-api-concepts.md](../00-overview/05-messages-api-concepts.md)
- Stream the response → [02-api-reference/10-streaming.md](../02-api-reference/10-streaming.md)
- Give Claude tools → [02-api-reference/02-tool-use.md](../02-api-reference/02-tool-use.md)
