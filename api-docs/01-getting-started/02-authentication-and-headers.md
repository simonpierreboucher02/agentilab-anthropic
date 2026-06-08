# Authentication & headers

Every Claude API request needs the right headers. Three are required.

## The three required headers

| Header | Value | Why |
|---|---|---|
| `x-api-key` | `sk-ant-...` | Authenticates you. |
| `anthropic-version` | `2023-06-01` | Pins the API schema. **Required** — omitting it returns 400. |
| `content-type` | `application/json` | Tells the API the body is JSON. |

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{"model":"claude-haiku-4-5","max_tokens":256,"messages":[{"role":"user","content":"Hi"}]}'
```

## Optional: `anthropic-beta`

Opt into beta features with a comma-separated list:

```
anthropic-beta: files-api-2025-04-14
```

The SDKs add the correct beta header for you when you call `client.beta.*` or pass `betas=[...]`.

## SDKs set headers automatically

You only set the key; the SDK adds `anthropic-version` and `content-type`.

**Python:**

```python
import os
from anthropic import Anthropic

# Picks up ANTHROPIC_API_KEY from env automatically if api_key is omitted
client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
```

**TypeScript:**

```typescript
import Anthropic from "@anthropic-ai/sdk";

// Reads ANTHROPIC_API_KEY from process.env
const client = new Anthropic();
```

## Auth errors

| Symptom | Cause | Fix |
|---|---|---|
| `401 authentication_error` | Missing/invalid/revoked key | Check `x-api-key`; regenerate if needed. |
| `400 invalid_request_error` "anthropic-version" | Missing version header | Add `anthropic-version: 2023-06-01`. |
| `403 permission_error` | Key lacks access to model/feature/billing | Check workspace permissions and billing. |

Error body shape:

```json
{
  "type": "error",
  "error": { "type": "authentication_error", "message": "invalid x-api-key" },
  "request_id": "req_..."
}
```

## OAuth (alternative)

For OAuth bearer tokens (e.g. from `ant auth login`), use `Authorization: Bearer <token>` **instead of** `x-api-key`. Do not send both — the API rejects requests carrying both credentials.
