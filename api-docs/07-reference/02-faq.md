# FAQ

### 1. Why is `anthropic-version` required?

It pins the request/response schema so future API changes don't silently break your code. Omitting it returns a 400. Use `anthropic-version: 2023-06-01`.

### 2. Why is `max_tokens` required?

It's a hard cap on output length — the most expensive part of a request. Forcing you to set it prevents runaway generation and unexpected cost. Set it to the largest output you actually need.

### 3. Which model should I use?

`claude-haiku-4-5` for cheap/fast/simple tasks, `claude-sonnet-4-6` for balanced quality, `claude-opus-4-8` for the hardest reasoning and long agents. Start small, escalate when needed.

### 4. How do I do function calling / tool use?

Define tools with JSON schemas, pass them in `tools`. Claude returns `tool_use` blocks; you execute and return `tool_result` blocks, looping until `end_turn`. See [02-api-reference/02-tool-use.md](../02-api-reference/02-tool-use.md).

### 5. Can Claude see images?

Yes. Send `image` content blocks (base64, URL, or uploaded `file_id`) in a user message. Vision is supported across the 4.x models. See [02-api-reference/03-vision-and-documents.md](../02-api-reference/03-vision-and-documents.md).

### 6. Can Claude read PDFs?

Yes, via `document` content blocks (base64, URL, or `file_id`). Claude reads text and layout. Enable citations for source attribution.

### 7. What is extended/adaptive thinking?

Internal reasoning before the answer. Use `thinking: {type: "adaptive"}` on current models and control depth with `output_config: {effort: ...}`. `budget_tokens` is removed on Opus 4.8/4.7. See [02-api-reference/04-extended-thinking.md](../02-api-reference/04-extended-thinking.md).

### 8. What is prompt caching and when should I use it?

Caching a stable prompt prefix so repeated requests reuse it at ~0.1× input price. Use it for large system prompts, reused documents, and big tool lists. Break-even ~2 requests. See [02-api-reference/05-prompt-caching.md](../02-api-reference/05-prompt-caching.md).

### 9. How do batches save money?

The Message Batches API processes requests asynchronously at **50% off**. Great for evals and bulk jobs that aren't latency-sensitive. See [02-api-reference/08-message-batches.md](../02-api-reference/08-message-batches.md).

### 10. Which SDKs are official?

Python (`anthropic`) and TypeScript (`@anthropic-ai/sdk`) are primary; Java, Go, Ruby, C#, and PHP also exist, plus Bedrock and Vertex variants. Any language can use raw HTTP.

### 11. Is the API stateful? Do I need to send history every time?

It's **stateless** — yes, send the full conversation each request. Append Claude's reply and the next user turn, then resend everything.

### 12. How do I stream responses?

Set `stream: true` (curl) or use `client.messages.stream(...)`. Required for outputs above ~16K tokens. See [02-api-reference/10-streaming.md](../02-api-reference/10-streaming.md).

### 13. How do I force JSON output?

Define one tool with your schema and set `tool_choice: {type: "tool", name: ...}`. The `tool_use.input` is your JSON. See [06-recipes/03-structured-extraction.md](../06-recipes/03-structured-extraction.md).

### 14. What happens when I hit a rate limit?

You get `429 rate_limit_error` with a `retry-after` header. The SDKs auto-retry with backoff. See [05-production-patterns/02-rate-limits-and-retries.md](../05-production-patterns/02-rate-limits-and-retries.md).

### 15. Can I call the API directly from the browser?

No — that exposes your key. Always proxy through a backend that holds the key. See [05-production-patterns/04-security-and-keys.md](../05-production-patterns/04-security-and-keys.md).

### 16. How is cost calculated?

Per token: `(input × input_price) + (output × output_price)`, per model. Cached reads are ~0.1×, batches 50% off. Check `usage` in the response.

### 17. How do I count tokens before sending?

`POST /v1/messages/count_tokens` (free). See [02-api-reference/06-count-tokens.md](../02-api-reference/06-count-tokens.md).

### 18. How is the Claude API different from the OpenAI API?

Different request shape (`messages` with content blocks, top-level `system`), different auth (`x-api-key` + required `anthropic-version`), different model names, and Anthropic-specific features (adaptive thinking, prompt caching with `cache_control`, 50%-off batches, document blocks). Tool use is conceptually similar (function calling) but uses `tool_use`/`tool_result` blocks. There's no drop-in compatibility — use the `anthropic` SDK.

### 19. Does Anthropic offer embeddings?

Not as a first-party endpoint at this time — use a third-party embedding provider for RAG retrieval, then send the retrieved text to Claude. (Verification needed: https://docs.anthropic.com)

### 20. What's the difference between this API and Managed Agents?

This Messages API + tool use lets you build agents where **you** run the loop and host tool execution. Managed Agents is a separate Anthropic product where Anthropic runs the loop and hosts the sandbox. This doc set covers the Messages API.
