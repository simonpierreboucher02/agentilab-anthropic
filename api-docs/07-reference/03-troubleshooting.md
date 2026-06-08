# Troubleshooting

Common errors, their cause, and the fix. Error bodies look like:

```json
{ "type": "error", "error": { "type": "...", "message": "..." }, "request_id": "req_..." }
```

## 401 — `authentication_error` (invalid x-api-key)

**Cause:** Missing, malformed, revoked, or wrong-environment API key.

**Fix:**
- Confirm `x-api-key` is set and starts with `sk-ant-`.
- Verify the key exists and isn't revoked in the Console.
- Check you're not also sending an `Authorization: Bearer` header (don't send both).
- Make sure the env var is actually loaded: `echo $ANTHROPIC_API_KEY`.

## 400 — missing `anthropic-version`

**Cause:** The required version header is absent.

**Fix:** Add `anthropic-version: 2023-06-01`. (The SDKs add it automatically — this usually appears in raw HTTP calls.)

## 400 — `max_tokens` is required / invalid

**Cause:** `max_tokens` omitted, zero, negative, or above the model's limit.

**Fix:** Always include a positive `max_tokens`. Keep it within the model's max output (stream for large values).

## 400 — roles must alternate / first message must be user

**Cause:** Messages don't start with `user`, or have an invalid role.

**Fix:** First message must be `user`. Valid roles are `user`/`assistant`. (Consecutive same-role messages are merged, which is allowed.)

## 400 — sampling params not allowed (Opus 4.8/4.7)

**Cause:** `temperature`, `top_p`, or `top_k` sent to a model that removed them.

**Fix:** Remove those params on Opus 4.8/4.7; steer behavior via prompting. They're accepted on Sonnet 4.6 / Haiku 4.5.

## 400 — `budget_tokens` not supported / >= max_tokens

**Cause:** Using `thinking: {type: "enabled", budget_tokens: N}` on Opus 4.8/4.7 (removed), or `budget_tokens >= max_tokens` on older models.

**Fix:** Use `thinking: {type: "adaptive"}` on current models. On older models keep `budget_tokens` < `max_tokens` (min 1024).

## 403 — `permission_error`

**Cause:** Key lacks access to the model/feature, or billing/credits issue.

**Fix:** Check workspace permissions and that the org has credits/billing. Some beta features need access.

## 404 — `not_found_error`

**Cause:** Typo in model ID or endpoint (e.g. `claude-sonnet-4.6` instead of `claude-sonnet-4-6`), or a retired model.

**Fix:** Use exact model IDs (dashes, no dots, no date suffix on aliases). Verify the endpoint path.

## 413 — `request_too_large`

**Cause:** Body/input exceeds size limits (huge images, very long context).

**Fix:** Reduce input — resize images, truncate/chunk documents, trim history. Consider the Files API.

## 429 — `rate_limit_error`

**Cause:** RPM/ITPM/OTPM exceeded.

**Fix:** Honor `retry-after`; let the SDK retry; throttle concurrency; request a higher tier. See [05-production-patterns/02-rate-limits-and-retries.md](../05-production-patterns/02-rate-limits-and-retries.md).

## 529 — `overloaded_error`

**Cause:** The API is temporarily overloaded.

**Fix:** Retry with exponential backoff + jitter; consider falling back to Haiku; queue requests. Check [status.anthropic.com](https://status.anthropic.com).

## 5xx — `api_error`

**Cause:** Anthropic-side error.

**Fix:** Retry with backoff. If persistent, check status page and include `request_id` when reporting.

## Output is cut off mid-sentence

**Cause:** `stop_reason: "max_tokens"` — you hit the cap.

**Fix:** Raise `max_tokens`, or stream and continue the generation.

## Prompt cache never hits (`cache_read_input_tokens` always 0)

**Cause:** A silent invalidator changes the prefix each request (timestamp/UUID in system prompt, unsorted JSON, varying tool set), or the prefix is below the cache minimum.

**Fix:** Make the prefix byte-identical and deterministic; ensure it exceeds the model minimum (4096 tokens for Opus/Haiku). See [02-api-reference/05-prompt-caching.md](../02-api-reference/05-prompt-caching.md).

## SDK times out on large outputs

**Cause:** Non-streaming request with high `max_tokens` exceeds the HTTP timeout.

**Fix:** Stream (`client.messages.stream`) for outputs above ~16K tokens.

## Tool result mismatch errors

**Cause:** `tool_result.tool_use_id` doesn't match a `tool_use.id`, or you didn't append the assistant's full `content` before the results.

**Fix:** Append `response.content` (preserving `tool_use` blocks), then send a `tool_result` for each `tool_use` with the exact `tool_use_id`.

> Always log `request_id` — it's the fastest path to support resolution.
