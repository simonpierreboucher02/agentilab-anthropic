# Files API — `POST /v1/files` (beta)

Upload documents and images once, then reference them by `file_id` across many Messages requests — avoiding repeated base64 uploads. The Files API is **beta** and requires a beta header.

```
anthropic-beta: files-api-2025-04-14
```

The SDKs set this header when you use `client.beta.files.*` and pass `betas=["files-api-2025-04-14"]`.

```
POST   https://api.anthropic.com/v1/files          # upload
GET    https://api.anthropic.com/v1/files          # list
GET    https://api.anthropic.com/v1/files/{id}     # metadata
GET    https://api.anthropic.com/v1/files/{id}/content  # download
DELETE https://api.anthropic.com/v1/files/{id}     # delete
```

## Key facts

| Item | Value |
|---|---|
| Max file size | 500 MB |
| Total storage | 100 GB / org |
| Persistence | Until deleted |
| Cost | Upload/list/delete free; content billed as input tokens when used |
| Availability | Not on Bedrock / Vertex |

## Upload (Python)

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

with open("report.pdf", "rb") as f:
    uploaded = client.beta.files.upload(
        file=("report.pdf", f, "application/pdf"),
        betas=["files-api-2025-04-14"],
    )
print("File ID:", uploaded.id)
```

## Use the file in a message (Python)

```python
resp = client.beta.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    betas=["files-api-2025-04-14"],
    messages=[{
        "role": "user",
        "content": [
            {"type": "text", "text": "Summarize the key findings."},
            {"type": "document", "source": {"type": "file", "file_id": uploaded.id}},
        ],
    }],
)
print(resp.content[0].text)
```

## Upload & use (TypeScript)

```typescript
import Anthropic, { toFile } from "@anthropic-ai/sdk";
import fs from "fs";

const client = new Anthropic();

const uploaded = await client.beta.files.upload({
  file: await toFile(fs.createReadStream("report.pdf"), undefined, {
    type: "application/pdf",
  }),
  betas: ["files-api-2025-04-14"],
});

const resp = await client.beta.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  betas: ["files-api-2025-04-14"],
  messages: [{
    role: "user",
    content: [
      { type: "text", text: "Summarize this report." },
      { type: "document", source: { type: "file", file_id: uploaded.id } },
    ],
  }],
});
console.log(resp.content[0].type === "text" ? resp.content[0].text : "");
```

## Upload (curl)

```bash
curl https://api.anthropic.com/v1/files \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "anthropic-beta: files-api-2025-04-14" \
  -F "file=@report.pdf;type=application/pdf"
```

## Manage files

```python
# List
for f in client.beta.files.list(betas=["files-api-2025-04-14"]).data:
    print(f.id, f.filename, f.size_bytes)

# Delete
client.beta.files.delete("file_011...", betas=["files-api-2025-04-14"])
```

## When to use it

- The same document/image is queried in **multiple** requests → upload once, reference many times.
- Large files you don't want to re-encode every call.
- Building a document library for RAG or QA.

> Verification needed: confirm beta header value, limits, and supported types at https://docs.anthropic.com/en/docs/build-with-claude/files
