# 02 — Configuration

The Anthropic MCP server is configured entirely through **environment variables**. This page covers every variable and how to set them in common MCP clients.

---

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | **Yes** | — | Your API key (`sk-ant-...`). Sent as the `x-api-key` header. |
| `ANTHROPIC_API_BASE_URL` | No | `https://api.anthropic.com/v1` | Base URL. Override for a proxy or gateway. |
| `ANTHROPIC_VERSION` | No | `2023-06-01` | Sent as the **required** `anthropic-version` header on every request. |
| `ANTHROPIC_BETA` | No | — | Sent as `anthropic-beta`. Needed for beta features (e.g. Files API). Comma-separate multiple flags. |
| `ANTHROPIC_TIMEOUT_MS` | No | `60000` | Per-request timeout (ms). Raise for long extended-thinking calls. |
| `ANTHROPIC_MAX_RETRIES` | No | `3` | Automatic retries on 429 / 5xx / 529 with exponential backoff. |
| `LOG_LEVEL` | No | `info` | `error` \| `warn` \| `info` \| `debug`. `debug` is verbose (keys remain redacted). |

---

## The version and beta headers

Two headers matter beyond auth:

- **`anthropic-version`** (from `ANTHROPIC_VERSION`) is **required by the API**. The server defaults it to `2023-06-01`. If it is ever unset/empty, requests fail with `400 invalid_request_error`.
- **`anthropic-beta`** (from `ANTHROPIC_BETA`) opts into beta features. Example values you might set:

```bash
# Enable the Files API beta (used by /files endpoints)
export ANTHROPIC_BETA="files-api-2025-04-14"
```

> Verification needed: confirm current beta flag names with https://docs.anthropic.com/en/api

---

## Setting variables locally

```bash
export ANTHROPIC_API_KEY="your_api_key_here"
export ANTHROPIC_VERSION="2023-06-01"
export ANTHROPIC_MAX_RETRIES="3"
export LOG_LEVEL="info"
node dist/index.js   # or: node anthropic.mjs
```

A `.env`-style approach (never commit the file):

```bash
ANTHROPIC_API_KEY=your_api_key_here
ANTHROPIC_VERSION=2023-06-01
ANTHROPIC_TIMEOUT_MS=60000
```

---

## Per-client configuration

### Claude Desktop

`~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "anthropic": {
      "command": "node",
      "args": ["/absolute/path/to/dist/index.js"],
      "env": {
        "ANTHROPIC_API_KEY": "your_api_key_here",
        "ANTHROPIC_VERSION": "2023-06-01",
        "ANTHROPIC_MAX_RETRIES": "3"
      }
    }
  }
}
```

For the prebuilt bundle, set `"args": ["/absolute/path/to/anthropic.mjs"]`.

### Generic MCP host (programmatic)

```json
{
  "command": "node",
  "args": ["/absolute/path/to/dist/index.js"],
  "env": { "ANTHROPIC_API_KEY": "your_api_key_here" }
}
```

### IDE agents (Cursor, Continue, etc.)

Most use the same stdio + env model. Point `command` at `node`, `args` at the server file, and put `ANTHROPIC_API_KEY` in `env`.

---

## Configuration tips

- **Cost control starts here.** There is no global token cap variable — enforce cost per call via `max_tokens` and model choice (see [07-production-deployment.md](07-production-deployment.md)).
- Use a separate key per environment (dev/prod) so you can rotate and track spend independently.
- Set `LOG_LEVEL=debug` only when diagnosing; switch back to `info` afterward.

> Verification needed: confirm config file location for your client with its own documentation.
