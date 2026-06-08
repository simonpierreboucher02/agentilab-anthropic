# Models — `GET /v1/models`

List available models or fetch details/capabilities for one. Use this to discover live context windows and feature support instead of hardcoding.

## List models

```
GET https://api.anthropic.com/v1/models
```

```bash
curl https://api.anthropic.com/v1/models \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01"
```

Response:

```json
{
  "data": [
    {
      "id": "claude-opus-4-8",
      "display_name": "Claude Opus 4.8",
      "created_at": "2025-...",
      "type": "model"
    }
  ],
  "has_more": false,
  "first_id": "claude-opus-4-8",
  "last_id": "claude-haiku-4-5"
}
```

Supports pagination params `limit`, `before_id`, `after_id`.

## Get one model

```
GET https://api.anthropic.com/v1/models/{model_id}
```

```bash
curl https://api.anthropic.com/v1/models/claude-opus-4-8 \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01"
```

```json
{
  "id": "claude-opus-4-8",
  "display_name": "Claude Opus 4.8",
  "created_at": "2025-...",
  "type": "model",
  "max_input_tokens": 1000000,
  "max_tokens": 128000,
  "capabilities": {
    "image_input": { "supported": true },
    "thinking": { "supported": true },
    "effort": { "max": { "supported": true } }
  }
}
```

> Verification needed: exact `capabilities` tree fields vary; confirm at https://docs.anthropic.com/en/api/models-list

## Python

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

# List
for m in client.models.list():
    print(m.id, "-", m.display_name)

# Retrieve one
m = client.models.retrieve("claude-opus-4-8")
print(m.id, m.display_name)
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

for await (const m of client.models.list()) {
  console.log(m.id, "-", m.display_name);
}

const opus = await client.models.retrieve("claude-opus-4-8");
console.log(opus.display_name);
```

## When to use it

- Render a model picker in a UI from live data.
- Check whether a model supports a feature (vision, thinking, effort) at runtime.
- Detect newly released models without redeploying.
