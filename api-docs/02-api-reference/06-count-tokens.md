# Count tokens — `POST /v1/messages/count_tokens`

Estimate how many input tokens a request will use **before** sending it. Useful for cost estimation, fitting within the context window, and validating prompt size. Counting tokens is free.

```
POST https://api.anthropic.com/v1/messages/count_tokens
```

## Request

Same `model`, `messages`, optional `system` and `tools` as `/v1/messages` — but **no** `max_tokens` and no generation happens.

| Field | Required | Notes |
|---|---|---|
| `model` | yes | Token counts are model-specific. |
| `messages` | yes | The conversation to measure. |
| `system` | no | Counted if present. |
| `tools` | no | Tool definitions add tokens; include them for accuracy. |

## Response

```json
{ "input_tokens": 2095 }
```

## Python

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

count = client.messages.count_tokens(
    model="claude-sonnet-4-6",
    system="You are a helpful assistant.",
    messages=[{"role": "user", "content": "Summarize the theory of relativity."}],
)
print("Input tokens:", count.input_tokens)

# Rough cost estimate at $3/1M input
print(f"~${count.input_tokens / 1e6 * 3:.6f}")
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const count = await client.messages.countTokens({
  model: "claude-sonnet-4-6",
  messages: [{ role: "user", content: "Summarize the theory of relativity." }],
});
console.log("Input tokens:", count.input_tokens);
```

## curl

```bash
curl https://api.anthropic.com/v1/messages/count_tokens \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-6",
    "messages": [{"role": "user", "content": "How many tokens is this?"}]
  }'
```

## Notes

- The count covers **input only**. To estimate total cost, add your expected output tokens (bounded by `max_tokens`).
- Different models tokenize differently — count against the same model you'll call.
- Include `tools` and `system` for an accurate number; they consume tokens too.

> Verification needed: confirm at https://docs.anthropic.com/en/docs/build-with-claude/token-counting
