# Claude as an agent

An **agent** is a loop where Claude decides what to do next, calls tools to act, observes results, and continues until the task is done. The Claude API supports this directly through **tool use** on the Messages endpoint.

## What makes it an agent (vs a single call)

| Single call | Agent |
|---|---|
| One request → one answer | Many requests in a loop |
| No external actions | Calls your tools to act |
| Fully specified up front | Model-driven trajectory |

```mermaid
flowchart TD
    Start[User goal] --> Call[Messages call with tools]
    Call --> Check{stop_reason?}
    Check -->|tool_use| Exec[Execute tool] --> Append[Append tool_result] --> Call
    Check -->|end_turn| Done[Return final answer]
```

## When to build an agent

Build an agent only when all of these hold (otherwise use a single call or a fixed workflow):

- **Complexity** — task is multi-step and hard to fully specify in advance.
- **Value** — the outcome justifies extra cost/latency.
- **Viability** — Claude is capable at this task type.
- **Recoverable errors** — mistakes can be caught (tests, review, rollback).

## The building blocks

1. **Tools** — functions with JSON schemas Claude can call. [Tool use reference](../02-api-reference/02-tool-use.md)
2. **The loop** — call → execute tool → return result → repeat. [Tool calling loop](02-tool-calling-loop.md)
3. **System prompt** — defines the agent's role, rules, and when to use which tool.
4. **Context management** — prune/summarize as the conversation grows; cache stable prefixes.
5. **Stop conditions** — cap iterations; handle `end_turn`, `refusal`, errors.

## Model choice for agents

- **Opus 4.8** — best for long-horizon, multi-step agentic work and coding.
- **Sonnet 4.6** — strong balance for most agents.
- **Haiku 4.5** — cheap subagents or simple, well-scoped loops.

## Recommended settings

- **Adaptive thinking** (`thinking: {type: "adaptive"}`) for non-trivial reasoning.
- **Effort** `high`/`xhigh` for hard agentic tasks; `low` for simple subagents.
- **Streaming** for long outputs to avoid timeouts.
- **Prompt caching** on the stable system prompt and tool list to cut cost across iterations.

## Tool design tips

- Promote risky/irreversible actions (send email, delete data) to **dedicated tools** so your harness can gate or confirm them.
- Write tool descriptions that say **when** to call, not just what they do.
- Keep the tool set small and focused; too many tools confuse selection.

See [shared agent design patterns] in the official docs and [02-tool-calling-loop.md](02-tool-calling-loop.md) for a complete implementation.

## Beyond DIY: Managed Agents

If you want Anthropic to **run the loop and host the tool sandbox** for you (server-managed, stateful sessions), see Anthropic's **Managed Agents** product. This doc set focuses on building agents yourself with the Messages API + tool use, which gives maximum control and runs the compute on your side.
