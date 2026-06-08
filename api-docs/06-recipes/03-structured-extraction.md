# Recipe: structured extraction (JSON)

Force Claude to return data matching a schema by defining a single tool and **requiring** it via `tool_choice`. The tool's `input` is your structured result.

## Why tool-forcing

Asking for JSON in prose can produce extra text or invalid JSON. Defining a tool with `input_schema` and forcing it guarantees the output conforms to your schema and arrives as a parsed object.

## Python

```python
import os, json
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

extract_tool = {
    "name": "extract_contact",
    "description": "Extract structured contact information from text.",
    "input_schema": {
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "email": {"type": "string"},
            "company": {"type": "string"},
            "interests": {"type": "array", "items": {"type": "string"}},
            "wants_demo": {"type": "boolean"},
        },
        "required": ["name", "email", "wants_demo"],
    },
}

text = ("Hi, I'm Jane Doe from Acme (jane@acme.com). "
        "I'm interested in your API and SDKs, and I'd love a demo.")

resp = client.messages.create(
    model="claude-haiku-4-5",
    max_tokens=512,
    tools=[extract_tool],
    tool_choice={"type": "tool", "name": "extract_contact"},  # force it
    messages=[{"role": "user", "content": text}],
)

# The tool_use block's input is your structured data
tool_use = next(b for b in resp.content if b.type == "tool_use")
data = tool_use.input
print(json.dumps(data, indent=2))
# {"name": "Jane Doe", "email": "jane@acme.com", "company": "Acme",
#  "interests": ["API", "SDKs"], "wants_demo": true}
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const extractTool: Anthropic.Tool = {
  name: "extract_contact",
  description: "Extract structured contact information from text.",
  input_schema: {
    type: "object",
    properties: {
      name: { type: "string" },
      email: { type: "string" },
      company: { type: "string" },
      interests: { type: "array", items: { type: "string" } },
      wants_demo: { type: "boolean" },
    },
    required: ["name", "email", "wants_demo"],
  },
};

const resp = await client.messages.create({
  model: "claude-haiku-4-5",
  max_tokens: 512,
  tools: [extractTool],
  tool_choice: { type: "tool", name: "extract_contact" },
  messages: [{ role: "user", content: "Jane Doe from Acme (jane@acme.com), wants a demo of the API." }],
});

const toolUse = resp.content.find((b) => b.type === "tool_use");
if (toolUse && toolUse.type === "tool_use") {
  console.log(JSON.stringify(toolUse.input, null, 2));
}
```

## curl

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-haiku-4-5",
    "max_tokens": 512,
    "tool_choice": {"type": "tool", "name": "extract_contact"},
    "tools": [{
      "name": "extract_contact",
      "description": "Extract contact info.",
      "input_schema": {"type":"object","properties":{"name":{"type":"string"},"email":{"type":"string"}},"required":["name","email"]}
    }],
    "messages": [{"role":"user","content":"Bob at bob@x.com"}]
  }'
```

Read the result from the `tool_use` block's `input` field in the response.

## Batch extraction

To extract from thousands of documents cheaply, run the same forced-tool request through the **Batches API** at 50% off — see [06-batch-processing.md](06-batch-processing.md).

## Tips

- Use `enum` for fixed categories (e.g. sentiment: positive/negative/neutral).
- Keep schemas flat where possible; deeply nested schemas are harder.
- Always parse `tool_use.input` as an object — it already is one in the SDKs.
- For native JSON-schema output (without tools), Anthropic also offers structured outputs (`output_config.format`) on supporting models — but tool-forcing works everywhere.
