# Recipe: agent with tools

A small but complete agent that can look things up and do calculations, running the full tool loop with an iteration cap.

## Python

```python
import os, json
from datetime import datetime, timezone
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

# --- Tools ---
def current_time(tz: str = "UTC") -> str:
    return datetime.now(timezone.utc).isoformat()

def calculate(expression: str) -> str:
    # NOTE: eval is unsafe in real apps; use a math parser.
    allowed = set("0123456789+-*/(). ")
    if not set(expression) <= allowed:
        return "Error: invalid characters"
    try:
        return str(eval(expression))
    except Exception as e:
        return f"Error: {e}"

TOOLS_IMPL = {"current_time": current_time, "calculate": calculate}

tools = [
    {"name": "current_time", "description": "Get the current UTC time. Call when asked about date/time.",
     "input_schema": {"type": "object", "properties": {"tz": {"type": "string"}}}},
    {"name": "calculate", "description": "Evaluate an arithmetic expression. Call for any math.",
     "input_schema": {"type": "object", "properties": {"expression": {"type": "string"}}, "required": ["expression"]}},
]

def run(goal, max_iters=6):
    messages = [{"role": "user", "content": goal}]
    for _ in range(max_iters):
        resp = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system="You are a precise assistant. Use tools for time and math; never guess.",
            tools=tools,
            messages=messages,
        )
        if resp.stop_reason == "end_turn":
            return "".join(b.text for b in resp.content if b.type == "text")
        if resp.stop_reason != "tool_use":
            return f"[stopped: {resp.stop_reason}]"

        messages.append({"role": "assistant", "content": resp.content})
        results = []
        for b in resp.content:
            if b.type == "tool_use":
                fn = TOOLS_IMPL.get(b.name)
                try:
                    out = fn(**b.input) if fn else f"Unknown tool {b.name}"
                    results.append({"type": "tool_result", "tool_use_id": b.id, "content": out})
                except Exception as e:
                    results.append({"type": "tool_result", "tool_use_id": b.id,
                                    "content": f"Error: {e}", "is_error": True})
        messages.append({"role": "user", "content": results})
    return "[max iterations reached]"

print(run("What is 1234 * 17, and what time is it right now?"))
```

## TypeScript

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

const impl: Record<string, (i: any) => string> = {
  current_time: () => new Date().toISOString(),
  calculate: ({ expression }) => {
    if (!/^[0-9+\-*/(). ]+$/.test(expression)) return "Error: invalid";
    try { return String(eval(expression)); } catch (e) { return `Error: ${e}`; }
  },
};

const tools: Anthropic.Tool[] = [
  { name: "current_time", description: "Get current UTC time.",
    input_schema: { type: "object", properties: {} } },
  { name: "calculate", description: "Evaluate an arithmetic expression.",
    input_schema: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] } },
];

async function run(goal: string, maxIters = 6): Promise<string> {
  let messages: Anthropic.MessageParam[] = [{ role: "user", content: goal }];
  for (let i = 0; i < maxIters; i++) {
    const resp = await client.messages.create({
      model: "claude-sonnet-4-6", max_tokens: 1024,
      system: "Use tools for time and math; never guess.",
      tools, messages,
    });
    if (resp.stop_reason === "end_turn")
      return resp.content.filter((b) => b.type === "text").map((b: any) => b.text).join("");
    if (resp.stop_reason !== "tool_use") return `[stopped: ${resp.stop_reason}]`;

    messages.push({ role: "assistant", content: resp.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const b of resp.content) {
      if (b.type === "tool_use") {
        results.push({ type: "tool_result", tool_use_id: b.id, content: impl[b.name](b.input) });
      }
    }
    messages.push({ role: "user", content: results });
  }
  return "[max iterations]";
}

console.log(await run("What is 1234 * 17, and what time is it?"));
```

## Notes

- Cap iterations to bound cost.
- Use clear "when to call" tool descriptions so Claude picks the right one.
- For destructive tools, add human confirmation — see [04-agent-integrations/02-tool-calling-loop.md](../04-agent-integrations/02-tool-calling-loop.md).
- The `eval` here is for demonstration only — use a safe math parser in production.
