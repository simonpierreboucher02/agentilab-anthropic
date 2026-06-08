# Recipe: simple chatbot

A minimal multi-turn chatbot that keeps history and streams replies.

## Python (CLI chatbot)

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

SYSTEM = "You are a friendly, concise assistant."
messages = []

print("Chat with Claude (Ctrl-C to quit)\n")
while True:
    try:
        user = input("You: ").strip()
    except (EOFError, KeyboardInterrupt):
        break
    if not user:
        continue

    messages.append({"role": "user", "content": user})

    print("Claude: ", end="", flush=True)
    with client.messages.stream(
        model="claude-haiku-4-5",
        max_tokens=1024,
        system=SYSTEM,
        messages=messages,
    ) as stream:
        for text in stream.text_stream:
            print(text, end="", flush=True)
        final = stream.get_final_message()
    print("\n")

    # Append Claude's reply so the next turn has context
    messages.append({"role": "assistant", "content": final.content})
```

## TypeScript (CLI chatbot)

```typescript
import Anthropic from "@anthropic-ai/sdk";
import * as readline from "node:readline/promises";

const client = new Anthropic();
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const SYSTEM = "You are a friendly, concise assistant.";
const messages: Anthropic.MessageParam[] = [];

while (true) {
  const user = (await rl.question("You: ")).trim();
  if (!user) continue;

  messages.push({ role: "user", content: user });

  process.stdout.write("Claude: ");
  const stream = client.messages.stream({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    system: SYSTEM,
    messages,
  });
  stream.on("text", (d) => process.stdout.write(d));
  const final = await stream.finalMessage();
  process.stdout.write("\n\n");

  messages.push({ role: "assistant", content: final.content });
}
```

## Managing growing history

History grows every turn → more tokens → more cost. Strategies:

- **Window**: keep only the last N turns.
- **Summarize**: replace old turns with a short summary.
- **Cache**: cache a stable system prompt; for long chats put a breakpoint on the latest turn.

```python
MAX_TURNS = 20
if len(messages) > MAX_TURNS * 2:
    messages = messages[-MAX_TURNS * 2:]  # keep recent user+assistant pairs
```

## Add a personality / rules

The `system` prompt controls tone, format, and constraints:

```python
SYSTEM = (
    "You are 'Nova', a helpful support agent for Acme Corp. "
    "Be warm but brief. Never make up product features. "
    "If you don't know, offer to escalate to a human."
)
```

## Upgrade ideas

- Swap to `claude-sonnet-4-6` for higher quality.
- Add tools to take actions → [06-recipes/02-agent-with-tools.md](02-agent-with-tools.md).
- Put it behind a backend + React UI → [03-code-examples](../03-code-examples/05-node-express-backend.md).
