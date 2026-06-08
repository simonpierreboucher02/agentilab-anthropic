# Vision & documents

Claude can read **images** and **documents (PDFs)** sent as content blocks in a `user` message. Three sources are supported: base64, URL, and uploaded file (`file_id` via the Files API).

## Images

Supported formats: JPEG, PNG, GIF, WebP. Image tokens count toward input cost (and the context window).

### Base64 image (Python)

```python
import os, base64
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

with open("chart.png", "rb") as f:
    data = base64.standard_b64encode(f.read()).decode("utf-8")

resp = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {"type": "image", "source": {
                "type": "base64", "media_type": "image/png", "data": data}},
            {"type": "text", "text": "What does this chart show?"},
        ],
    }],
)
print(resp.content[0].text)
```

### URL image (TypeScript)

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const resp = await client.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  messages: [{
    role: "user",
    content: [
      { type: "image", source: { type: "url", url: "https://example.com/photo.jpg" } },
      { type: "text", text: "Describe this image." },
    ],
  }],
});
console.log(resp.content[0].type === "text" ? resp.content[0].text : "");
```

### curl (base64)

```bash
B64=$(base64 -i chart.png)
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d "{
    \"model\": \"claude-sonnet-4-6\",
    \"max_tokens\": 1024,
    \"messages\": [{\"role\":\"user\",\"content\":[
      {\"type\":\"image\",\"source\":{\"type\":\"base64\",\"media_type\":\"image/png\",\"data\":\"$B64\"}},
      {\"type\":\"text\",\"text\":\"What is in this image?\"}
    ]}]
  }"
```

## Documents (PDF)

Use a `document` content block. Claude reads both text and visual layout. PDFs are billed by their token equivalent.

### Base64 PDF (Python)

```python
import os, base64
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

with open("report.pdf", "rb") as f:
    pdf = base64.standard_b64encode(f.read()).decode("utf-8")

resp = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {"type": "document", "source": {
                "type": "base64", "media_type": "application/pdf", "data": pdf}},
            {"type": "text", "text": "Summarize the key findings."},
        ],
    }],
)
print(resp.content[0].text)
```

### Document by URL

```json
{ "type": "document", "source": { "type": "url", "url": "https://example.com/report.pdf" } }
```

### Document by uploaded file_id

Upload once via the Files API, then reference it (cheaper if reused across calls):

```json
{ "type": "document", "source": { "type": "file", "file_id": "file_011..." } }
```

See [09-files-api.md](09-files-api.md).

## Citations

Add `"citations": { "enabled": true }` to a `document` block to have Claude cite the passages it used. Requires the Files-API beta header when using `file_id`.

## Multiple images / docs

Include several blocks in one message. Claude can compare images or reason across documents. Watch the context window and cost — large PDFs add many tokens.

## Cost & caching tip

For a large document you'll query repeatedly, add `"cache_control": { "type": "ephemeral" }` to the document block so subsequent questions reuse it at ~0.1× input price. See [05-prompt-caching.md](05-prompt-caching.md).

> Verification needed: confirm image size/resolution limits and supported PDF features at https://docs.anthropic.com/en/docs/build-with-claude/vision and .../pdf-support
