# Message Batches API — `POST /v1/messages/batches`

Process many Messages API requests **asynchronously** at **50% of standard token prices**. Ideal for evaluations, bulk classification, dataset generation, and any non-latency-sensitive workload.

```
POST https://api.anthropic.com/v1/messages/batches
```

## Key facts

| Limit | Value |
|---|---|
| Max requests / batch | 100,000 |
| Max batch size | 256 MB |
| Typical completion | < 1 hour (max 24h) |
| Results retention | 29 days |
| Cost | **50% off** all token usage |
| Features | All Messages features (vision, tools, caching, thinking) |

## Lifecycle

```mermaid
flowchart LR
    A[Create batch] --> B[processing_status: in_progress]
    B --> C[poll/retrieve]
    C -->|ended| D[fetch results]
    C -->|in_progress| C
```

## Create a batch

Each request has a `custom_id` (your label) and `params` (a normal Messages body).

### Python

```python
import os, time
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

batch = client.messages.batches.create(requests=[
    {"custom_id": "q1", "params": {
        "model": "claude-haiku-4-5", "max_tokens": 256,
        "messages": [{"role": "user", "content": "Capital of France?"}]}},
    {"custom_id": "q2", "params": {
        "model": "claude-haiku-4-5", "max_tokens": 256,
        "messages": [{"role": "user", "content": "Capital of Japan?"}]}},
])
print("Batch:", batch.id, batch.processing_status)

# Poll
while True:
    batch = client.messages.batches.retrieve(batch.id)
    if batch.processing_status == "ended":
        break
    time.sleep(30)

# Stream results
for result in client.messages.batches.results(batch.id):
    if result.result.type == "succeeded":
        print(result.custom_id, "->", result.result.message.content[0].text)
    elif result.result.type == "errored":
        print(result.custom_id, "ERROR", result.result.error)
    elif result.result.type == "expired":
        print(result.custom_id, "EXPIRED")
```

### TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const batch = await client.messages.batches.create({
  requests: [
    { custom_id: "q1", params: {
      model: "claude-haiku-4-5", max_tokens: 256,
      messages: [{ role: "user", content: "Capital of France?" }] } },
    { custom_id: "q2", params: {
      model: "claude-haiku-4-5", max_tokens: 256,
      messages: [{ role: "user", content: "Capital of Japan?" }] } },
  ],
});

let status = batch;
while (status.processing_status !== "ended") {
  await new Promise((r) => setTimeout(r, 30_000));
  status = await client.messages.batches.retrieve(batch.id);
}

for await (const result of await client.messages.batches.results(batch.id)) {
  if (result.result.type === "succeeded") {
    const block = result.result.message.content[0];
    console.log(result.custom_id, "->", block.type === "text" ? block.text : "");
  }
}
```

### curl

```bash
curl https://api.anthropic.com/v1/messages/batches \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "requests": [
      {"custom_id":"q1","params":{"model":"claude-haiku-4-5","max_tokens":256,"messages":[{"role":"user","content":"Capital of France?"}]}}
    ]
  }'
```

## Other operations

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/v1/messages/batches` | List batches |
| `GET` | `/v1/messages/batches/{id}` | Retrieve a batch (status, counts) |
| `GET` | `/v1/messages/batches/{id}/results` | Stream results (JSONL) |
| `POST` | `/v1/messages/batches/{id}/cancel` | Cancel a batch |
| `DELETE` | `/v1/messages/batches/{id}` | Delete a batch |

## Result types

| `result.type` | Meaning |
|---|---|
| `succeeded` | `result.message` is a normal Messages response. |
| `errored` | `result.error` has the failure (validation vs server). |
| `expired` | Not processed within 24h — resubmit. |
| `canceled` | Canceled before processing. |

> Verification needed: confirm limits and pricing at https://docs.anthropic.com/en/docs/build-with-claude/batch-processing
