# Python examples

Install the official SDK:

```bash
pip install anthropic
```

All examples read the key from `os.environ`. The SDK also auto-reads `ANTHROPIC_API_KEY` if you omit `api_key`.

## Basic message

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

resp = client.messages.create(
    model="claude-haiku-4-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Explain recursion simply."}],
)
print(resp.content[0].text)
```

## System prompt + multi-turn

```python
messages = [
    {"role": "user", "content": "Hi, I'm learning Python."},
    {"role": "assistant", "content": "Great! What would you like to learn?"},
    {"role": "user", "content": "How do list comprehensions work?"},
]
resp = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    system="You are a concise Python tutor.",
    messages=messages,
)
print(resp.content[0].text)
```

## Streaming

```python
with client.messages.stream(
    model="claude-sonnet-4-6",
    max_tokens=2048,
    messages=[{"role": "user", "content": "Tell me a story."}],
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
    final = stream.get_final_message()
print("\nOutput tokens:", final.usage.output_tokens)
```

## Tool use with the SDK tool runner (beta)

The tool runner automates the loop. Decorate your function with `@beta_tool`; the schema is derived from the signature/types.

```python
import os
from anthropic import Anthropic
from anthropic.lib.tools import beta_tool

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

@beta_tool
def get_weather(location: str) -> str:
    """Get current weather for a city.

    Args:
        location: City and state, e.g. San Francisco, CA
    """
    return f"68F and clear in {location}"

result = client.beta.messages.tool_runner(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    tools=[get_weather],
    messages=[{"role": "user", "content": "Weather in Boston?"}],
)
# tool_runner returns a runner; get the final message:
final = result.until_done()
print(final.content[-1].text)
```

> Verification needed: confirm `tool_runner` / `@beta_tool` API at https://github.com/anthropics/anthropic-sdk-python

## Tool use — manual loop (full control)

```python
import os
from anthropic import Anthropic

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

tools = [{
    "name": "add",
    "description": "Add two numbers.",
    "input_schema": {"type": "object",
        "properties": {"a": {"type": "number"}, "b": {"type": "number"}},
        "required": ["a", "b"]},
}]

def add(a, b):
    return str(a + b)

messages = [{"role": "user", "content": "What is 17 + 25?"}]
while True:
    resp = client.messages.create(
        model="claude-sonnet-4-6", max_tokens=512, tools=tools, messages=messages)
    if resp.stop_reason != "tool_use":
        print(next(b.text for b in resp.content if b.type == "text"))
        break
    messages.append({"role": "assistant", "content": resp.content})
    results = [
        {"type": "tool_result", "tool_use_id": b.id, "content": add(**b.input)}
        for b in resp.content if b.type == "tool_use"
    ]
    messages.append({"role": "user", "content": results})
```

## Raw HTTP (requests) — no SDK

```python
import os, requests

resp = requests.post(
    "https://api.anthropic.com/v1/messages",
    headers={
        "x-api-key": os.environ["ANTHROPIC_API_KEY"],
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    },
    json={
        "model": "claude-haiku-4-5",
        "max_tokens": 256,
        "messages": [{"role": "user", "content": "Hello via raw HTTP"}],
    },
    timeout=60,
)
resp.raise_for_status()
print(resp.json()["content"][0]["text"])
```

## Error handling

```python
import anthropic

try:
    resp = client.messages.create(
        model="claude-haiku-4-5", max_tokens=256,
        messages=[{"role": "user", "content": "Hi"}])
except anthropic.RateLimitError:
    print("Rate limited — back off")
except anthropic.AuthenticationError:
    print("Bad API key")
except anthropic.APIError as e:
    print("API error", e.status, e.message)
```

## Async

```python
import asyncio, os
from anthropic import AsyncAnthropic

client = AsyncAnthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

async def main():
    resp = await client.messages.create(
        model="claude-haiku-4-5", max_tokens=256,
        messages=[{"role": "user", "content": "Hi async"}])
    print(resp.content[0].text)

asyncio.run(main())
```
