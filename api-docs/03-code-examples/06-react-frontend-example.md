# React frontend example

> **Security warning:** Never call the Anthropic API directly from React (or any browser code). Doing so ships your `ANTHROPIC_API_KEY` to every visitor, who can extract it and spend your credits. **Always call your own backend**, which holds the key server-side. This example calls the Express proxy from [05-node-express-backend.md](05-node-express-backend.md).

```mermaid
flowchart LR
    React -->|/api/chat| Backend
    Backend -->|key| Anthropic
    Anthropic --> Backend --> React
```

## Simple (non-streaming) chat component

```tsx
import { useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

export function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: "user" as const, content: input }];
    setMessages(next);
    setInput("");
    setLoading(true);

    // Calls YOUR backend, not Anthropic directly
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: next }),
    });
    const data = await res.json();
    setMessages([...next, { role: "assistant", content: data.text }]);
    setLoading(false);
  }

  return (
    <div>
      <div>
        {messages.map((m, i) => (
          <p key={i}><b>{m.role}:</b> {m.content}</p>
        ))}
      </div>
      <input value={input} onChange={(e) => setInput(e.target.value)}
             onKeyDown={(e) => e.key === "Enter" && send()} />
      <button onClick={send} disabled={loading}>
        {loading ? "..." : "Send"}
      </button>
    </div>
  );
}
```

## Streaming chat component (SSE)

Consumes the `/api/chat/stream` SSE endpoint from the backend example.

```tsx
import { useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

export function StreamingChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: "user" as const, content: input }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");

    const res = await fetch("/api/chat/stream", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: next }),
    });

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Parse SSE lines
      const lines = buffer.split("\n\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const data = line.replace(/^data: /, "");
        if (data === "[DONE]") return;
        try {
          const { delta } = JSON.parse(data);
          if (delta) {
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = {
                role: "assistant",
                content: copy[copy.length - 1].content + delta,
              };
              return copy;
            });
          }
        } catch { /* ignore non-JSON keep-alives */ }
      }
    }
  }

  return (
    <div>
      {messages.map((m, i) => <p key={i}><b>{m.role}:</b> {m.content}</p>)}
      <input value={input} onChange={(e) => setInput(e.target.value)}
             onKeyDown={(e) => e.key === "Enter" && send()} />
      <button onClick={send}>Send</button>
    </div>
  );
}
```

## Key points

- The frontend never sees the API key.
- The backend validates input, pins the model, and caps `max_tokens`.
- Streaming uses SSE forwarded by the backend — smooth token-by-token rendering.
- Add auth on the backend so only logged-in users can spend your quota.
