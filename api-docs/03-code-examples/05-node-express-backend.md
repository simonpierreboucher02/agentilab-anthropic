# Node + Express backend (key-hiding proxy)

A minimal backend that holds your API key server-side and exposes safe endpoints to your frontend. Never put the key in the browser.

```mermaid
flowchart LR
    Browser -->|POST /api/chat| Express
    Express -->|x-api-key| Anthropic[Anthropic API]
    Anthropic --> Express --> Browser
```

```bash
npm install express @anthropic-ai/sdk
```

## server.js

```javascript
import express from "express";
import Anthropic from "@anthropic-ai/sdk";

const app = express();
app.use(express.json({ limit: "1mb" }));

// Key stays on the server, read from the environment
const client = new Anthropic(); // ANTHROPIC_API_KEY from env

const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 1024;

// --- Simple JSON endpoint ---
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;

  // Validate input before forwarding
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages must be a non-empty array" });
  }
  for (const m of messages) {
    if (!["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
      return res.status(400).json({ error: "invalid message shape" });
    }
  }

  try {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: "You are a helpful assistant.",
      messages,
    });
    const text = resp.content.find((b) => b.type === "text")?.text ?? "";
    res.json({ text, usage: resp.usage });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: "rate limited, try again" });
    }
    if (err instanceof Anthropic.APIError) {
      return res.status(502).json({ error: "upstream error", status: err.status });
    }
    console.error(err);
    res.status(500).json({ error: "internal error" });
  }
});

// --- Streaming passthrough (SSE to the browser) ---
app.post("/api/chat/stream", async (req, res) => {
  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages required" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages,
    });

    stream.on("text", (delta) => {
      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    });

    await stream.finalMessage();
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: "stream failed" })}\n\n`);
    res.end();
  }
});

app.listen(3000, () => console.log("Listening on http://localhost:3000"));
```

## Run

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
node --env-file=.env server.js   # or just: node server.js
```

## Hardening checklist

- **Validate every field** from the client (done above). Cap message count and length.
- **Set `max_tokens` server-side** — don't let the client pick an arbitrary value.
- **Pin the model server-side** unless you intentionally allow selection from an allowlist.
- **Add auth** (session/JWT) so only your users can call it.
- **Rate-limit per user** (e.g. `express-rate-limit`) to protect your spend.
- **Never echo the key** in logs or error responses.
- **CORS**: restrict origins to your frontend.

See [05-production-patterns/04-security-and-keys.md](../05-production-patterns/04-security-and-keys.md).
