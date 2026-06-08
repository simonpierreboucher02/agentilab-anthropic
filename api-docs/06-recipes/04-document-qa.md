# Recipe: document Q&A (PDF)

Ask questions over a PDF. Two approaches: inline base64 (one-off) or Files API (reuse across many questions). Cache the document to make repeated questions cheap.

## One-off: base64 PDF (Python)

```python
import os, base64
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

with open("contract.pdf", "rb") as f:
    pdf = base64.standard_b64encode(f.read()).decode("utf-8")

def ask(question):
    resp = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        messages=[{
            "role": "user",
            "content": [
                {"type": "document",
                 "source": {"type": "base64", "media_type": "application/pdf", "data": pdf},
                 "cache_control": {"type": "ephemeral"}},   # cache the doc
                {"type": "text", "text": question},
            ],
        }],
    )
    return resp.content[0].text

print(ask("What is the termination notice period?"))
print(ask("Who are the parties to this contract?"))  # second call reads the cached doc
```

The first call writes the document to cache; later calls within the TTL read it at ~0.1× input price.

## Reusable: upload once via Files API (Python)

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

with open("contract.pdf", "rb") as f:
    uploaded = client.beta.files.upload(
        file=("contract.pdf", f, "application/pdf"),
        betas=["files-api-2025-04-14"],
    )

def ask(question):
    resp = client.beta.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        betas=["files-api-2025-04-14"],
        messages=[{
            "role": "user",
            "content": [
                {"type": "document", "source": {"type": "file", "file_id": uploaded.id},
                 "citations": {"enabled": True}},
                {"type": "text", "text": question},
            ],
        }],
    )
    return resp

result = ask("Summarize the payment terms and cite the sections.")
for block in result.content:
    if block.type == "text":
        print(block.text)
```

With `citations: {enabled: true}`, Claude returns citation blocks pointing to the source passages.

## TypeScript (base64)

```typescript
import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";

const client = new Anthropic();
const pdf = fs.readFileSync("contract.pdf").toString("base64");

async function ask(question: string) {
  const resp = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [{
      role: "user",
      content: [
        { type: "document",
          source: { type: "base64", media_type: "application/pdf", data: pdf },
          cache_control: { type: "ephemeral" } },
        { type: "text", text: question },
      ],
    }],
  });
  return resp.content[0].type === "text" ? resp.content[0].text : "";
}

console.log(await ask("What is the governing law?"));
```

## Large documents

- Cache the document (shown above) when asking multiple questions.
- For documents larger than the context window, **chunk and retrieve** the relevant sections (RAG) — see [04-agent-integrations/05-rag-with-claude.md](../04-agent-integrations/05-rag-with-claude.md).
- Watch token cost — a big PDF adds many input tokens per call (caching mitigates this).

## Tips

- Use Sonnet/Opus for long, complex documents.
- Ask Claude to **say it doesn't know** when the answer isn't in the document.
- Enable citations for auditability.
