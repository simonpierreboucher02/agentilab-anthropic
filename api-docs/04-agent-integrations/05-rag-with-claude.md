# RAG with Claude

**Retrieval-Augmented Generation (RAG)** = retrieve relevant context from your knowledge base, then feed it to Claude with the user's question so the answer is grounded in your data. Claude has no built-in vector store; you supply the retrieval.

## Architecture

```mermaid
flowchart LR
    Q[User question] --> Embed[Embed query]
    Embed --> VS[(Vector store)]
    VS -->|top-k chunks| Build[Build prompt:<br/>context + question]
    Build -->|/v1/messages| Claude
    Claude --> Ans[Grounded answer + citations]
```

1. **Index** (offline): chunk documents, embed them, store vectors.
2. **Retrieve** (per query): embed the question, find top-k similar chunks.
3. **Generate**: send the chunks + question to Claude; ask it to cite sources.

> Anthropic does not currently offer a first-party embeddings endpoint — use a third-party embedding provider (or a hosted vector DB) for the retrieval step. Verification needed: https://docs.anthropic.com/en/docs/build-with-claude/embeddings

## Prompt structure

Put the **stable** retrieved context in the system prompt (cacheable), and the **varying** question last:

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

def answer(question, chunks):
    # chunks: list of {"id": ..., "text": ...} from your retriever
    context = "\n\n".join(f"[{c['id']}] {c['text']}" for c in chunks)

    resp = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=[
            {
                "type": "text",
                "text": (
                    "Answer ONLY from the provided context. "
                    "Cite sources by their [id]. If the context doesn't contain "
                    "the answer, say you don't know.\n\n"
                    f"CONTEXT:\n{context}"
                ),
                "cache_control": {"type": "ephemeral"},  # reuse across questions on same docs
            }
        ],
        messages=[{"role": "user", "content": question}],
    )
    return resp.content[0].text

chunks = [
    {"id": "doc1#3", "text": "The refund window is 30 days from purchase."},
    {"id": "doc2#1", "text": "Refunds are processed within 5 business days."},
]
print(answer("How long do refunds take?", chunks))
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

async function answer(question: string, chunks: { id: string; text: string }[]) {
  const context = chunks.map((c) => `[${c.id}] ${c.text}`).join("\n\n");
  const resp = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: [{
      type: "text",
      text: `Answer ONLY from the context and cite [id]s. If unknown, say so.\n\nCONTEXT:\n${context}`,
      cache_control: { type: "ephemeral" },
    }],
    messages: [{ role: "user", content: question }],
  });
  return resp.content[0].type === "text" ? resp.content[0].text : "";
}
```

## Citations via documents

For PDF/document sources, use `document` content blocks with `"citations": {"enabled": true}` to get structured citations back, rather than asking for `[id]` references in text. See [02-api-reference/03-vision-and-documents.md](../02-api-reference/03-vision-and-documents.md).

## Cost & quality tips

- **Cache the context** when asking multiple questions over the same documents — big savings.
- **Retrieve tightly** — fewer, more-relevant chunks beat dumping everything (less cost, less distraction).
- **Tell Claude to refuse** when the context lacks the answer, to reduce hallucination.
- **Cite sources** so users can verify.
- For huge corpora queried often, consider the Files API + caching, or a tool that retrieves on demand inside an agent loop.

## Agentic RAG

Instead of retrieving once up front, give Claude a `search` tool so it retrieves iteratively as it reasons (see [02-tool-calling-loop.md](02-tool-calling-loop.md)). This handles multi-hop questions better at higher cost.
