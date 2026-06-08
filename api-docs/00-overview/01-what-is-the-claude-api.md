# What is the Claude API?

The **Claude API** is Anthropic's HTTPS REST API for sending prompts to Claude models and receiving generated responses. It is the foundation of the Claude Developer Platform.

## The one endpoint that matters

Almost everything runs through a single endpoint:

```
POST https://api.anthropic.com/v1/messages
```

You send a list of `messages` (the conversation so far) plus a `model` and `max_tokens`, and Claude returns its next message. Advanced capabilities — tool use, vision, PDFs, extended thinking, prompt caching, streaming — are all **features of this same endpoint**, not separate APIs.

```mermaid
flowchart LR
    A[Your app] -->|POST /v1/messages| B[Claude API]
    B -->|Message response| A
    B -.->|tool_use stop_reason| A
    A -.->|tool_result| B
```

## Stateless by design

The API holds **no conversation state**. Each request must include the full history you want Claude to see. To continue a conversation, append Claude's reply to your `messages` array and send the whole thing again. This makes the API easy to scale and reason about, but means you are responsible for managing context.

## What's included beyond `/v1/messages`

| Endpoint | Purpose |
|---|---|
| `POST /v1/messages` | Generate a response (the core endpoint) |
| `POST /v1/messages/count_tokens` | Count tokens before sending |
| `GET /v1/models`, `GET /v1/models/{id}` | List / inspect models |
| `POST /v1/messages/batches` | Async bulk processing at 50% cost |
| `POST /v1/files` (beta) | Upload documents/images for reuse |
| `/v1/organizations/...` | Admin API (org/workspace/key management) |

## How you call it

- **Official SDKs** — Python (`anthropic`) and TypeScript (`@anthropic-ai/sdk`) are the recommended path. They handle retries, streaming, typed errors, and helpers. SDKs also exist for Java, Go, Ruby, C#, and PHP, plus Amazon Bedrock and Google Vertex AI variants.
- **Raw HTTP** — any language can call the REST endpoints directly with the right headers.

## Who it's for

Developers building chatbots, agents, document-analysis tools, content pipelines, coding assistants, and any product that needs strong natural-language reasoning.

> Verification needed: confirm endpoint list with https://docs.anthropic.com/en/api
