# API design & authentication

## REST over HTTPS, JSON in/out

- **Base URL:** `https://api.anthropic.com/v1`
- **Transport:** HTTPS only.
- **Bodies:** JSON request, JSON response (or SSE when streaming).
- **Stateless:** no server-side session; send full context each request.

## Authentication — `x-api-key`

Authenticate with your secret API key in the `x-api-key` header:

```
x-api-key: sk-ant-...
```

Keys are created in the [Anthropic Console](https://console.anthropic.com/). Treat the key like a password — store it in an environment variable or secrets manager, never in client-side code or version control. See [04-security-and-keys.md](../05-production-patterns/04-security-and-keys.md).

> Note: When using OAuth-based auth (e.g. via the `ant` CLI), the token goes on `Authorization: Bearer <token>` instead of `x-api-key`. Don't set both — the API rejects requests that send both `x-api-key` and an `Authorization` bearer.

## Required: `anthropic-version`

**Every request must include the API version header:**

```
anthropic-version: 2023-06-01
```

This pins the request/response schema so future API changes don't silently break your integration. Omitting it returns a `400 invalid_request_error`. `2023-06-01` is the current stable version.

## Optional: `anthropic-beta`

Beta features are opted into with a comma-separated `anthropic-beta` header:

```
anthropic-beta: files-api-2025-04-14
anthropic-beta: files-api-2025-04-14,context-1m-2025-08-07
```

Examples of beta-gated features: the Files API, the 1M context window on some models, and various tool/agent features. The official SDKs set the right beta header automatically when you use the corresponding `client.beta.*` methods or pass `betas=[...]`.

## The three headers you always need

```bash
-H "x-api-key: $ANTHROPIC_API_KEY"
-H "anthropic-version: 2023-06-01"
-H "content-type: application/json"
```

## Request ID for support

Every response includes a `request-id` header (and `request_id` in error bodies). Include it when reporting issues to Anthropic — it lets them trace the request.

> Verification needed: confirm the current `anthropic-version` value and active beta headers with https://docs.anthropic.com/en/api
