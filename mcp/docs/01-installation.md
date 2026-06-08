# 01 — Installation

This guide installs the **Anthropic (Claude) MCP server** from AgentiLab. There is **no `git clone`** — you fetch the prebuilt bundle or the source installer over `curl`.

---

## Prerequisites

| Requirement | Notes |
|-------------|-------|
| Node.js ≥ 18 | The server runs on Node and speaks MCP over stdio. Check with `node --version`. |
| An Anthropic API key | Create one at https://console.anthropic.com. Format `sk-ant-...`. |
| `curl` | For fetching the bundle/installer. |
| An MCP client | Claude Desktop, an IDE agent, or your own MCP host. |

> **Cost note.** Installation is free, but every call you later make with `anthropic_messages` is **billed**. Have a key tied to an account/quota you control.

---

## Option A — Prebuilt bundle (recommended, Node only)

The fastest path. A single self-contained `.mjs` file.

```bash
# 1. Download the prebuilt bundle
curl -fsSL https://www.agentilab.ai/prebuilt/anthropic.mjs -o anthropic.mjs

# 2. Provide your key and run
export ANTHROPIC_API_KEY="your_api_key_here"
node anthropic.mjs
```

The process starts and waits for MCP messages on stdio. There is no HTTP port — your MCP client launches and talks to it.

---

## Option B — From source (build locally)

Use this if you want to inspect/modify the TypeScript or produce a `dist/index.js`.

```bash
# Fetch + run the installer (downloads source, installs deps, builds)
curl -fsSL https://www.agentilab.ai/fetch/anthropic/install.sh | bash
```

The installer produces a build at `dist/index.js`. Run it with:

```bash
export ANTHROPIC_API_KEY="your_api_key_here"
node dist/index.js
```

> Always read a piped installer before running it in production:
> ```bash
> curl -fsSL https://www.agentilab.ai/fetch/anthropic/install.sh -o install.sh
> less install.sh   # review
> bash install.sh
> ```

---

## Verify the install

A quick smoke test — list models is a cheap, **non-billed** call:

1. Start the server (Option A or B).
2. From your MCP client, call `anthropic_models` with no arguments.
3. You should receive a JSON list of available models (`claude-opus-4-8`, `claude-sonnet-4-6`, `claude-haiku-4-5`, …).

If you get `401 authentication_error`, your `ANTHROPIC_API_KEY` is wrong — see [08-troubleshooting.md](08-troubleshooting.md).

---

## Next steps

- Configure environment variables and your client: [02-configuration.md](02-configuration.md)
- Learn the four tools: [03-tools-reference.md](03-tools-reference.md)
- Wire up Claude Desktop: [../examples/claude-desktop-config.json](../examples/claude-desktop-config.json)

> Verification needed: confirm the exact installer URL and build output path with https://docs.anthropic.com/en/api and the AgentiLab package page.
