# Glossary

**Token** — The unit the model reads and bills by. Roughly 4 characters / 0.75 words of English per token. Cost is per token, separately for input and output.

**Context window** — The maximum number of tokens (input + output) a model can handle in one request. Opus/Sonnet 4.x: up to 1M; Haiku 4.5: 200K.

**`max_tokens`** — Required parameter capping how many tokens the model may generate. Hitting it truncates output (`stop_reason: max_tokens`).

**Content block** — An element of a message's `content` array. Types: `text`, `image`, `document`, `tool_use`, `tool_result`, `thinking`.

**System prompt** — Top-level `system` field that sets persona, rules, and context for the whole conversation, separate from the user/assistant turns.

**Role** — `user` (human/your app) or `assistant` (Claude). First message must be `user`.

**Tool use (function calling)** — Mechanism where Claude requests a call to one of your defined tools via a `tool_use` block; you execute it and return a `tool_result`. Basis of agents.

**`tool_choice`** — Controls tool usage: `auto`, `any` (must use some tool), `tool` (must use a named tool), `none`.

**`tool_use_id`** — ID linking a `tool_use` request to its `tool_result`. Must match.

**`stop_reason`** — Why the model stopped: `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `refusal`, `pause_turn`.

**Extended thinking** — Internal reasoning the model does before answering, returned as `thinking` blocks. Enabled via `thinking`.

**Adaptive thinking** — `thinking: {type: "adaptive"}` — the model decides when/how much to think. The recommended mode on current models; replaces fixed `budget_tokens`.

**Effort** — `output_config: {effort: "low"|"medium"|"high"|"max"}` — controls thinking depth and overall token spend. `max` is Opus-tier only.

**`budget_tokens`** — Legacy fixed thinking budget (`thinking: {type: "enabled", budget_tokens: N}`). Removed on Opus 4.8/4.7; deprecated on 4.6.

**Prompt caching** — Caching a stable prompt prefix so repeated requests reuse it at ~0.1× input price. Marked with `cache_control`.

**`cache_control`** — `{"type": "ephemeral"}` on a content block, creating a cache breakpoint up to that block. Default TTL 5 min; `ttl: "1h"` for 1 hour.

**Ephemeral** — The cache type used for prompt caching; short-lived (5-min or 1-h TTL).

**Cache write / read** — Writing a new cache entry costs ~1.25× (5-min TTL); reading an existing one costs ~0.1×.

**`usage`** — Response object reporting `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`.

**Streaming (SSE)** — Receiving the response incrementally as Server-Sent Events. Required for very large outputs.

**Batch / Message Batches API** — Asynchronous bulk processing (`/v1/messages/batches`) at 50% cost; up to 100,000 requests per batch.

**`custom_id`** — Your label on each batch request; results are matched back to it.

**Files API** — Beta endpoint (`/v1/files`) to upload documents/images once and reference by `file_id`.

**`anthropic-version`** — Required header pinning the API schema (`2023-06-01`).

**`anthropic-beta`** — Optional header opting into beta features (comma-separated).

**`x-api-key`** — Header carrying your secret API key for authentication.

**`request_id`** — Identifier on every response/error for tracing and support.

**Vision** — Sending images as `image` content blocks for the model to analyze.

**RAG (Retrieval-Augmented Generation)** — Retrieving relevant context and feeding it to the model so answers are grounded in your data.

**MCP (Model Context Protocol)** — Open standard for connecting AI apps to external tools/data via MCP servers.

**Agent** — A loop where the model calls tools, observes results, and continues until a goal is met.
