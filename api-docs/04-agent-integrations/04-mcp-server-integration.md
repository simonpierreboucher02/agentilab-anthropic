# MCP server integration (this provider)

AgentiLab provides a **prebuilt MCP server** for the Claude API. It lets any MCP-capable client (Claude Desktop, Claude Code, or your own agent) call the Anthropic API through a standard tool interface, with the API key held by the server.

## Tools exposed

| Tool | Purpose | Maps to |
|---|---|---|
| `anthropic_messages` | Send a Messages request and get the response | `POST /v1/messages` |
| `anthropic_count_tokens` | Count input tokens for a prompt | `POST /v1/messages/count_tokens` |
| `anthropic_models` | List models / get model details | `GET /v1/models`, `/v1/models/{id}` |
| `anthropic_request` | Make a raw, arbitrary API request (escape hatch) | any `/v1/...` endpoint |

## Configuration

The server reads the API key from the environment:

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Your Claude API key. |
| `ANTHROPIC_BASE_URL` | no | Override base URL (proxy/gateway). |

## Install (prebuilt + install.sh)

Use the provider's installer, or the AgentiLab fetch mechanism, to install the **prebuilt** binary — no manual build needed.

```bash
# Fetch and run the installer (from the provider folder)
curl -fsSL https://agentilab.example/anthropic/install.sh | bash

# Or run the bundled installer if you've fetched the provider locally
./install.sh
```

The installer drops the prebuilt MCP server binary on your PATH (e.g. `anthropic-mcp`).

> AgentiLab agents can also `/fetch` the provider package and run the bundled `install.sh` directly, or use the prebuilt artifact shipped with this provider.

## Register with an MCP client

Add the server to your client's MCP config. Example (Claude Desktop / Claude Code style):

```json
{
  "mcpServers": {
    "anthropic": {
      "command": "anthropic-mcp",
      "env": {
        "ANTHROPIC_API_KEY": "sk-ant-..."
      }
    }
  }
}
```

After restarting the client, the four `anthropic_*` tools become available.

## Example tool call (conceptual)

A client would invoke `anthropic_messages` with arguments mirroring the Messages body:

```json
{
  "model": "claude-haiku-4-5",
  "max_tokens": 512,
  "messages": [{ "role": "user", "content": "Hello via MCP" }]
}
```

The server forwards it (adding the required headers and key), and returns the parsed response.

## Security

- The **key lives in the server's environment**, not in the client prompt or the model's context.
- Scope the key to a dedicated workspace and rotate it periodically.
- If exposing the server beyond localhost, put it behind auth and restrict who can call it.

## See also

- MCP concepts: [03-mcp-and-claude.md](03-mcp-and-claude.md)
- The `mcp/` folder in this provider package contains the server source, prebuilt artifacts, and `install.sh`.

> Verification needed: confirm exact binary name, install URL, and tool argument schemas in the provider's `mcp/` folder.
