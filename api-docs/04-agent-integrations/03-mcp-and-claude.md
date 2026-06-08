# Claude and MCP (Model Context Protocol)

**MCP (Model Context Protocol)** is an open standard for connecting AI applications to external tools, data, and prompts via **MCP servers**. Instead of hardcoding every integration, an MCP client connects to MCP servers that each expose a set of tools/resources in a standard shape.

## Why it matters for Claude

MCP lets you reuse the same tool servers across many AI apps. A single MCP server (e.g. for GitHub, a database, or your internal API) can be consumed by:

- **Claude Desktop** — users add MCP servers in config; Claude can then use those tools.
- **Claude Code** — connects to MCP servers to extend the coding agent.
- **Your own apps** — act as an MCP client and feed the server's tools into a Claude tool-use loop.

```mermaid
flowchart LR
    subgraph Clients
      CD[Claude Desktop]
      CC[Claude Code]
      App[Your app]
    end
    Clients -->|MCP| S1[GitHub MCP server]
    Clients -->|MCP| S2[DB MCP server]
    Clients -->|MCP| S3[Custom MCP server]
```

## How Claude Desktop / Claude Code use MCP

These products are **MCP clients**. You register servers in their configuration (command + args, or a URL). The client launches/connects to each server, discovers its tools, and surfaces them to Claude. When Claude calls a tool, the client routes the call to the right MCP server and returns the result — the same `tool_use` / `tool_result` pattern you'd implement manually, handled for you.

Example Claude Desktop config (conceptual):

```json
{
  "mcpServers": {
    "my-tools": {
      "command": "node",
      "args": ["/path/to/server.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

## Bridging MCP tools into the Messages API yourself

If you're building your own app, you can connect to an MCP server, list its tools, convert them to Claude tool definitions, and run the normal tool-use loop. The Python SDK provides MCP conversion helpers (`anthropic.lib.tools.mcp`) to turn MCP tools into tool-runner tools.

Conceptually:

1. Connect to the MCP server (stdio or HTTP transport).
2. List its tools; map each to `{name, description, input_schema}`.
3. Pass them as `tools` to `messages.create`.
4. When Claude emits `tool_use`, forward the call to the MCP server, return the result as `tool_result`.

## This provider's MCP server

AgentiLab ships a **prebuilt MCP server for the Claude API itself**, exposing tools to send messages, count tokens, list models, and make raw requests. See [04-mcp-server-integration.md](04-mcp-server-integration.md).

> Verification needed: confirm MCP client configuration and SDK helpers at https://modelcontextprotocol.io and https://docs.anthropic.com
