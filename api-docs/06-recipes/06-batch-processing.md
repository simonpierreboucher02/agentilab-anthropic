# Recipe: batch processing

Process a large list of inputs asynchronously at **50% cost** with the Message Batches API. Example: classify the sentiment of many reviews.

## Python — end to end

```python
import os, time, json
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

reviews = [
    "Absolutely love this product, works perfectly!",
    "Terrible. Broke after one day.",
    "It's okay, nothing special.",
    # ... up to 100,000
]

# 1. Build batch requests, one per review, each with a unique custom_id
requests = [
    {
        "custom_id": f"review-{i}",
        "params": {
            "model": "claude-haiku-4-5",
            "max_tokens": 16,
            "system": "Classify sentiment as exactly one word: positive, negative, or neutral.",
            "messages": [{"role": "user", "content": review}],
        },
    }
    for i, review in enumerate(reviews)
]

# 2. Create the batch
batch = client.messages.batches.create(requests=requests)
print("Batch:", batch.id)

# 3. Poll until done
while True:
    batch = client.messages.batches.retrieve(batch.id)
    print("Status:", batch.processing_status,
          "succeeded:", batch.request_counts.succeeded)
    if batch.processing_status == "ended":
        break
    time.sleep(30)

# 4. Collect results (order not guaranteed — match by custom_id)
sentiments = {}
for result in client.messages.batches.results(batch.id):
    if result.result.type == "succeeded":
        text = result.result.message.content[0].text.strip().lower()
        sentiments[result.custom_id] = text
    else:
        sentiments[result.custom_id] = f"[{result.result.type}]"

for i in range(len(reviews)):
    print(f"review-{i}: {sentiments.get(f'review-{i}')}")
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const reviews = ["Love it!", "Broke instantly.", "It's fine."];

const batch = await client.messages.batches.create({
  requests: reviews.map((review, i) => ({
    custom_id: `review-${i}`,
    params: {
      model: "claude-haiku-4-5",
      max_tokens: 16,
      system: "Reply with one word: positive, negative, or neutral.",
      messages: [{ role: "user", content: review }],
    },
  })),
});

let status = batch;
while (status.processing_status !== "ended") {
  await new Promise((r) => setTimeout(r, 30_000));
  status = await client.messages.batches.retrieve(batch.id);
}

for await (const result of await client.messages.batches.results(batch.id)) {
  if (result.result.type === "succeeded") {
    const b = result.result.message.content[0];
    console.log(result.custom_id, b.type === "text" ? b.text.trim() : "");
  }
}
```

## Key practices

- **Unique `custom_id`** per request — results come back unordered; match by it.
- **Handle all result types**: `succeeded`, `errored`, `expired`, `canceled`.
- **Persist the batch ID** so you can poll later; you don't have to keep a process running.
- **Up to 100,000 requests / 256 MB** per batch; most finish within an hour (max 24h).
- **Combine with caching**: a shared cached prefix across batch requests stacks the discounts.
- Results are retrievable for **29 days**.

## When to batch vs. real-time

| Batch | Real-time |
|---|---|
| Evals, bulk classification, dataset gen, offline enrichment | Chat, agents, anything a user waits on |
| 50% cheaper, async | Full price, synchronous |

See the full reference: [02-api-reference/08-message-batches.md](../02-api-reference/08-message-batches.md).
