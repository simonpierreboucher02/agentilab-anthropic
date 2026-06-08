/**
 * Secret-redaction helpers shared by the logger and error mapping so that
 * Anthropic API keys never leak into logs or tool responses.
 *
 * Anthropic authenticates via an `x-api-key: sk-ant-...` header, so the primary
 * leak vectors are stray `sk-ant-...` keys (Anthropic echoes "invalid x-api-key"
 * in some auth errors) and any `x-api-key` header values that pass through.
 */

// Anthropic secret keys all begin with `sk-ant-`.
const ANT_KEY_RE = /sk-ant-[A-Za-z0-9_-]+/g;
// `x-api-key: <token>` substrings (the Anthropic auth mechanism).
const X_API_KEY_RE = /(x-api-key["'\s:=]+)[A-Za-z0-9._-]+/gi;
// Long opaque token-like strings (defensive catch-all for stray secrets).
const TOKEN_RE = /\b[A-Za-z0-9]{40,}\b/g;

const REDACTED = "[REDACTED]";

/** Field names whose values should always be redacted. */
const SENSITIVE_KEY_RE =
  /(api[-_]?key|apikey|x-api-key|authorization|token|secret|password|bearer)/i;

/**
 * Masks Anthropic API keys (`sk-ant-...`), `x-api-key` header substrings, and
 * long token-like strings within a free-form string.
 */
export function redact(input: string): string {
  if (typeof input !== "string") {
    return input;
  }
  return input
    .replace(X_API_KEY_RE, `$1${REDACTED}`)
    .replace(ANT_KEY_RE, REDACTED)
    .replace(TOKEN_RE, REDACTED);
}

/**
 * Deep-clones a value, redacting any string content and any field whose key
 * name looks like a credential. Safe to call on errors, params, or responses
 * before logging.
 */
export function redactObject<T>(obj: T, seen = new WeakSet<object>()): T {
  if (obj == null) {
    return obj;
  }

  if (typeof obj === "string") {
    return redact(obj) as unknown as T;
  }

  if (typeof obj !== "object") {
    return obj;
  }

  // Guard against circular references.
  if (seen.has(obj as object)) {
    return obj;
  }
  seen.add(obj as object);

  if (Array.isArray(obj)) {
    return obj.map((item) => redactObject(item, seen)) as unknown as T;
  }

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEY_RE.test(key)) {
      out[key] = REDACTED;
    } else {
      out[key] = redactObject(value, seen);
    }
  }
  return out as unknown as T;
}

/**
 * Returns a redacted deep clone of `obj` suitable for emitting to clients or
 * logs. Alias of {@link redactObject} with a clearer call-site name.
 */
export function sanitizeOutput<T>(obj: T): T {
  return redactObject(obj);
}
