# The tool-calling loop (full agentic loop)

A complete, runnable agentic loop in Python and TypeScript with multiple tools, parallel tool handling, error handling, and an iteration cap.

## Loop rules

1. Call `/v1/messages` with `tools`.
2. If `stop_reason == "tool_use"`, **append the full `response.content`** (preserves `tool_use` blocks), execute every `tool_use` block, then send **all** `tool_result` blocks in one `user` message.
3. Repeat until `stop_reason == "end_turn"` (or `refusal`, or your iteration cap).
4. Each `tool_result` must carry the matching `tool_use_id`.

```mermaid
sequenceDiagram
    participant App
    participant Claude
    participant Tools
    App->>Claude: goal + tools
    loop until end_turn
        Claude-->>App: tool_use block(s)
        App->>Tools: execute each
        Tools-->>App: results
        App->>Claude: tool_result block(s)
    end
    Claude-->>App: final text
```

## Python — multi-tool agent

```python
import os, json
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

# --- Tool implementations ---
def get_weather(location):
    return f"72F, sunny in {location}"

def search_web(query):
    return f"Top result for '{query}': example.com/article"

TOOL_FUNCS = {"get_weather": get_weather, "search_web": search_web}

tools = [
    {"name": "get_weather", "description": "Current weather for a city.",
     "input_schema": {"type": "object", "properties": {"location": {"type": "string"}}, "required": ["location"]}},
    {"name": "search_web", "description": "Search the web. Call when you need recent info.",
     "input_schema": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}},
]

def run_agent(user_goal, max_iters=8):
    messages = [{"role": "user", "content": user_goal}]
    for _ in range(max_iters):
        resp = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=2048,
            system="You are a helpful research agent. Use tools when needed.",
            tools=tools,
            messages=messages,
        )

        if resp.stop_reason == "end_turn":
            return "".join(b.text for b in resp.content if b.type == "text")
        if resp.stop_reason == "refusal":
            return "[Claude refused this request]"
        if resp.stop_reason != "tool_use":
            return "[Unexpected stop: %s]" % resp.stop_reason

        messages.append({"role": "assistant", "content": resp.content})

        results = []
        for block in resp.content:
            if block.type == "tool_use":
                fn = TOOL_FUNCS.get(block.name)
                try:
                    output = fn(**block.input) if fn else f"Unknown tool {block.name}"
                    results.append({"type": "tool_result", "tool_use_id": block.id, "content": output})
                except Exception as e:
                    results.append({"type": "tool_result", "tool_use_id": block.id,
                                    "content": f"Error: {e}", "is_error": True})
        messages.append({"role": "user", "content": results})

    return "[Hit max iterations]"

print(run_agent("What's the weather in Paris, and find a recent article about the city?"))
```

## TypeScript — multi-tool agent

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const toolFuncs: Record<string, (input: any) => string> = {
  get_weather: ({ location }) => `72F, sunny in ${location}`,
  search_web: ({ query }) => `Top result for '${query}': example.com`,
};

const tools: Anthropic.Tool[] = [
  { name: "get_weather", description: "Current weather for a city.",
    input_schema: { type: "object", properties: { location: { type: "string" } }, required: ["location"] } },
  { name: "search_web", description: "Search the web for recent info.",
    input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
];

async function runAgent(goal: string, maxIters = 8): Promise<string> {
  let messages: Anthropic.MessageParam[] = [{ role: "user", content: goal }];

  for (let i = 0; i < maxIters; i++) {
    const resp = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      system: "You are a helpful research agent. Use tools when needed.",
      tools,
      messages,
    });

    if (resp.stop_reason === "end_turn")
      return resp.content.filter((b) => b.type === "text").map((b: any) => b.text).join("");
    if (resp.stop_reason === "refusal") return "[refused]";
    if (resp.stop_reason !== "tool_use") return `[stop: ${resp.stop_reason}]`;

    messages.push({ role: "assistant", content: resp.content });

    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const b of resp.content) {
      if (b.type === "tool_use") {
        const fn = toolFuncs[b.name];
        try {
          results.push({ type: "tool_result", tool_use_id: b.id,
            content: fn ? fn(b.input) : `Unknown tool ${b.name}` });
        } catch (e) {
          results.push({ type: "tool_result", tool_use_id: b.id,
            content: `Error: ${e}`, is_error: true });
        }
      }
    }
    messages.push({ role: "user", content: results });
  }
  return "[max iterations]";
}

console.log(await runAgent("Weather in Paris and a recent article about it?"));
```

## Human-in-the-loop approval

Before executing a destructive tool, pause and ask a human:

```python
for block in resp.content:
    if block.type == "tool_use" and block.name == "delete_record":
        if not confirm(f"Delete {block.input}? [y/N] "):
            results.append({"type": "tool_result", "tool_use_id": block.id,
                            "content": "User denied this action.", "is_error": True})
            continue
        # ... proceed
```

## Tips

- **Always cap iterations** to avoid runaway cost.
- **Cache** the system prompt + tool list (stable prefix) for cheaper iterations.
- **Parse `block.input` as an object**, never string-match.
- For **server-side tools** (code execution, web search) you may see `stop_reason: "pause_turn"` — re-send to resume.
