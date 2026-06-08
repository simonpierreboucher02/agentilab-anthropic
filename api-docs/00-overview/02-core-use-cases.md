# Core use cases

The Claude API is a general-purpose reasoning engine. These are the patterns it's most commonly used for, with a pointer to the relevant docs and the recommended model tier.

## 1. Conversational assistants / chatbots

Multi-turn dialog with a system prompt that sets persona and rules. You manage history; Claude generates each reply.

- Docs: [05-messages-api-concepts.md](05-messages-api-concepts.md), [06-recipes/01-simple-chatbot.md](../06-recipes/01-simple-chatbot.md)
- Tier: Haiku for cheap chat, Sonnet for quality.

## 2. Agents (tool use / function calling)

Give Claude a set of tools (functions with JSON schemas). Claude decides when to call them; your code executes and returns results in a loop until the task is done.

- Docs: [02-api-reference/02-tool-use.md](../02-api-reference/02-tool-use.md), [04-agent-integrations/02-tool-calling-loop.md](../04-agent-integrations/02-tool-calling-loop.md)
- Tier: Opus or Sonnet for reliable tool selection.

## 3. Structured data extraction

Force Claude to return JSON matching a schema by defining a single tool and using `tool_choice` to require it.

- Docs: [06-recipes/03-structured-extraction.md](../06-recipes/03-structured-extraction.md)
- Tier: Haiku or Sonnet.

## 4. Document understanding & RAG

Send PDFs/text or retrieved snippets and ask questions over them. Combine with prompt caching to reuse a large document cheaply.

- Docs: [02-api-reference/03-vision-and-documents.md](../02-api-reference/03-vision-and-documents.md), [04-agent-integrations/05-rag-with-claude.md](../04-agent-integrations/05-rag-with-claude.md), [06-recipes/04-document-qa.md](../06-recipes/04-document-qa.md)
- Tier: Sonnet/Opus for long, complex docs.

## 5. Vision

Analyze images: describe photos, read charts, OCR screenshots, inspect UI mockups.

- Docs: [02-api-reference/03-vision-and-documents.md](../02-api-reference/03-vision-and-documents.md)
- Tier: any 4.x model (vision supported across the line).

## 6. Complex reasoning with extended thinking

Let Claude reason internally before answering for math, planning, and multi-step problems.

- Docs: [02-api-reference/04-extended-thinking.md](../02-api-reference/04-extended-thinking.md)
- Tier: Opus / Sonnet.

## 7. High-volume / batch processing

Run thousands of independent prompts asynchronously at half the cost.

- Docs: [02-api-reference/08-message-batches.md](../02-api-reference/08-message-batches.md), [06-recipes/06-batch-processing.md](../06-recipes/06-batch-processing.md)
- Tier: Haiku for cost; any model supported.

## Decision quick-reference

```mermaid
flowchart TD
    Q[What do you need?] --> A{Take actions /<br/>call functions?}
    A -->|Yes| Tools[Tool use → agent loop]
    A -->|No| B{Need JSON out?}
    B -->|Yes| Extract[Tool-forced extraction]
    B -->|No| C{Large reused context?}
    C -->|Yes| Cache[Prompt caching + RAG]
    C -->|No| D{Many independent jobs?}
    D -->|Yes| Batch[Message Batches API]
    D -->|No| Chat[Plain Messages API]
```
