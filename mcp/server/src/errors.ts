/**
 * Typed error hierarchy for the Anthropic (Claude) MCP server.
 *
 * `AnthropicError` is the base; subclasses map to distinct failure modes. HTTP
 * responses are converted into the right subclass via `mapHttpError()`, and any
 * error can be rendered into an MCP-safe, API-key-redacted tool error payload
 * via `toToolError()`.
 */

import { redact, redactObject } from "./utils/sanitize.js";

export type AnthropicErrorCode =
  | "auth_error"
  | "validation_error"
  | "rate_limit_error"
  | "timeout_error"
  | "server_error"
  | "network_error"
  | "unknown_error";

export class AnthropicError extends Error {
  public readonly status?: number;
  public readonly code: AnthropicErrorCode;
  public readonly details?: unknown;

  constructor(
    message: string,
    code: AnthropicErrorCode,
    options?: { status?: number; details?: unknown; cause?: unknown },
  ) {
    super(
      message,
      options?.cause !== undefined ? { cause: options.cause } : undefined,
    );
    this.name = new.target.name;
    this.code = code;
    this.status = options?.status;
    this.details = options?.details;
    // Maintain prototype chain when targeting older runtimes / transpiled output.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 401/403 — missing or invalid API key. Never retried. */
export class AnthropicAuthError extends AnthropicError {
  constructor(message: string, options?: { status?: number; details?: unknown }) {
    super(message, "auth_error", {
      status: options?.status ?? 401,
      details: options?.details,
    });
  }
}

/** 400/404/422 — invalid request parameters. Never retried. */
export class AnthropicValidationError extends AnthropicError {
  constructor(message: string, options?: { status?: number; details?: unknown }) {
    super(message, "validation_error", {
      status: options?.status ?? 400,
      details: options?.details,
    });
  }
}

/** 429 — rate limited / quota exceeded. Retryable. */
export class AnthropicRateLimitError extends AnthropicError {
  constructor(message: string, options?: { status?: number; details?: unknown }) {
    super(message, "rate_limit_error", {
      status: options?.status ?? 429,
      details: options?.details,
    });
  }
}

/** Request exceeded the configured timeout. Retryable. */
export class AnthropicTimeoutError extends AnthropicError {
  constructor(message: string, options?: { details?: unknown; cause?: unknown }) {
    super(message, "timeout_error", {
      details: options?.details,
      cause: options?.cause,
    });
  }
}

/** 529 (overloaded) / 5xx — upstream server error. Retryable. */
export class AnthropicServerError extends AnthropicError {
  constructor(message: string, options?: { status?: number; details?: unknown }) {
    super(message, "server_error", {
      status: options?.status ?? 500,
      details: options?.details,
    });
  }
}

/**
 * Extract a human-readable message from an Anthropic error response body.
 *
 * Anthropic returns errors as a JSON object with an `error` field, e.g.:
 *   { "type": "error",
 *     "error": { "type": "authentication_error", "message": "invalid x-api-key" },
 *     "request_id": "req_..." }
 */
function extractMessage(body: unknown, fallback: string): string {
  if (typeof body === "string" && body.trim().length > 0) {
    return body;
  }
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    const err = obj.error;
    if (err && typeof err === "object") {
      const msg = (err as Record<string, unknown>).message;
      if (typeof msg === "string" && msg.trim().length > 0) {
        return msg;
      }
    }
    if (typeof err === "string" && err.trim().length > 0) {
      return err;
    }
    const topMsg = obj.message;
    if (typeof topMsg === "string" && topMsg.trim().length > 0) {
      return topMsg;
    }
  }
  return fallback;
}

/**
 * Map a non-2xx HTTP response to the appropriate {@link AnthropicError}
 * subclass. Reads the message from `body.error.message` when present.
 *
 * The message and the retained `details` body are passed through redaction to
 * guarantee no key ever reaches the error object (e.g. an "invalid x-api-key"
 * message that might echo the offending key).
 */
export function mapHttpError(status: number, body: unknown): AnthropicError {
  const details = redactObject(body);
  if (status === 401 || status === 403) {
    return new AnthropicAuthError(
      redact(extractMessage(body, "Unauthorized: missing or invalid x-api-key.")),
      { status, details },
    );
  }
  if (status === 400 || status === 404 || status === 422) {
    return new AnthropicValidationError(
      redact(extractMessage(body, "Invalid request.")),
      { status, details },
    );
  }
  if (status === 429) {
    return new AnthropicRateLimitError(
      redact(extractMessage(body, "Rate limit exceeded or quota exhausted.")),
      { status, details },
    );
  }
  // 529 is Anthropic's "overloaded_error"; treat it (and all 5xx) as retryable.
  if (status === 529 || status >= 500) {
    return new AnthropicServerError(
      redact(extractMessage(body, `Anthropic server error (HTTP ${status}).`)),
      { status, details },
    );
  }
  return new AnthropicError(
    redact(extractMessage(body, `Unexpected HTTP error (status ${status}).`)),
    "unknown_error",
    { status, details },
  );
}

/**
 * MCP tool result shape for an error. The MCP SDK expects tool handlers to
 * return `{ content: [...], isError: true }` for recoverable errors so the
 * model can read and react to them.
 */
export type ToolErrorResult = {
  isError: true;
  content: Array<{ type: "text"; text: string }>;
};

/**
 * Convert any thrown value into an MCP-safe tool error payload. All output is
 * passed through {@link redactObject} to guarantee no API key leaks back to the
 * model or the transport.
 */
export function toToolError(err: unknown): ToolErrorResult {
  let payload: {
    error: string;
    code: AnthropicErrorCode;
    status?: number;
    details?: unknown;
  };

  if (err instanceof AnthropicError) {
    payload = {
      error: err.message,
      code: err.code,
      status: err.status,
      details: err.details,
    };
  } else if (err instanceof Error) {
    payload = { error: err.message, code: "unknown_error" };
  } else {
    payload = { error: "Unknown error", code: "unknown_error", details: err };
  }

  const safe = redactObject(payload);
  const text = JSON.stringify(safe, null, 2);

  return {
    isError: true,
    content: [{ type: "text", text }],
  };
}
