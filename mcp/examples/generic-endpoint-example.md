# Example — Generic Endpoint (`anthropic_request`)

`anthropic_request` is a passthrough to **any** Anthropic endpoint. Use it for endpoints the typed tools don't cover (batches, files, beta features). Auth, `anthropic-version`, and `anthropic-beta` headers are injected automatically.

---

## A. Message Batches — bulk jobs at ~50% cost

Batches process many requests asynchronously at roughly half the standard rate. Ideal for non-interactive bulk work.

### Create a batch — `POST /messages/batches`

```json
{
  "method": "POST",
  "path": "/messages/batches",
  "body": {
    "requests": [
      {
        "custom_id": "doc-001",
        "params": {
          "model": "claude-haiku-4-5",
          "max_tokens": 256,
          "messages": [{ "role": "user", "content": "Summarize document 001: ..." }]
        }
      },
      {
        "custom_id": "doc-002",
        "params": {
          "model": "claude-haiku-4-5",
          "max_tokens": 256,
          "messages": [{ "role": "user", "content": "Summarize document 002: ..." }]
        }
      }
    ]
  }
}
```

Response (abridged):

```json
{
  "id": "msgbatch_01GGG",
  "type": "message_batch",
  "processing_status": "in_progress",
  "request_counts": { "processing": 2, "succeeded": 0, "errored": 0 }
}
```

### Poll the batch — `GET /messages/batches/{id}`

```json
{ "method": "GET", "path": "/messages/batches/msgbatch_01GGG" }
```

```json
{ "id": "msgbatch_01GGG", "processing_status": "ended",
  "request_counts": { "succeeded": 2, "errored": 0 },
  "results_url": "https://api.anthropic.com/v1/messages/batches/msgbatch_01GGG/results" }
```

### Fetch results — `GET .../results`

```json
{ "method": "GET", "path": "/messages/batches/msgbatch_01GGG/results" }
```

Each line maps a `custom_id` to its message result.

> Verification needed: confirm batch request/response shape with https://docs.anthropic.com/en/docs/build-with-claude/batch-processing

---

## B. Count tokens via passthrough — `POST /messages/count_tokens`

Equivalent to `anthropic_count_tokens`; shown to demonstrate flexibility.

```json
{
  "method": "POST",
  "path": "/messages/count_tokens",
  "body": {
    "model": "claude-sonnet-4-6",
    "system": "You are a helpful assistant.",
    "messages": [{ "role": "user", "content": "Roughly how many tokens is this prompt?" }]
  }
}
```

```json
{ "input_tokens": 27 }
```

Use this before large jobs to budget cost.

---

## C. List models — `GET /models`

```json
{ "method": "GET", "path": "/models" }
```

(Equivalent to `anthropic_models` with no arguments.)

---

## D. Beta — Files API (requires `ANTHROPIC_BETA`)

The Files API is a **beta** feature. You **must** set `ANTHROPIC_BETA` (e.g. `files-api-2025-04-14`) before calling, or you'll get `400 invalid_request_error`.

### List files — `GET /files`

```json
{ "method": "GET", "path": "/files" }
```

Response (abridged):

```json
{ "data": [ { "id": "file_01HHH", "filename": "contract.pdf", "size_bytes": 482113, "type": "file" } ] }
```

The returned `file_id` can then be referenced from a `document`/`image` content block in `anthropic_messages`.

> Verification needed: confirm the Files API beta flag and request format with https://docs.anthropic.com/en/api

---

## Notes

- `method` defaults to `POST` when a `body` is present, `GET` otherwise.
- Errors use the standard `{ "type": "error", "error": { ... } }` envelope — see [../docs/05-error-handling.md](../docs/05-error-handling.md).
- Calls that hit `/messages` or `/messages/batches` are **billed** — mind cost.
