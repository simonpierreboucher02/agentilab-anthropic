/**
 * Typed HTTP client for the Anthropic (Claude) API.
 *
 * Wraps the documented v1 endpoints using the global `fetch`. Each request is
 * wrapped with a timeout and a retry policy. Non-2xx responses (or bodies
 * carrying `type: "error"`) are converted into typed errors via `mapHttpError`.
 *
 * Auth model (important): Anthropic authenticates via an `x-api-key: <key>`
 * HEADER (NOT a Bearer token and NOT a query-string parameter), and REQUIRES an
 * `anthropic-version` header. An optional `anthropic-beta` header carries
 * comma-separated beta flags when configured. Message/token endpoints use POST
 * with a JSON body; model listing uses GET.
 *
 * Error semantics: Anthropic returns errors as
 *   {"type":"error","error":{"type","message"},"request_id"}.
 * We check `!response.ok` first; we also treat a body whose top-level `type` is
 * "error" as an error even on a 2xx status.
 */

import type { Config } from "./config.js";
import {
  mapHttpError,
  AnthropicTimeoutError,
  AnthropicError,
} from "./errors.js";
import { logger } from "./logger.js";
import { withTimeout } from "./utils/timeout.js";
import { withRetry } from "./utils/retry.js";

/* -------------------------------------------------------------------------- */
/* Request/response types                                                      */
/* -------------------------------------------------------------------------- */

/** A JSON request body. Kept broad since the tool layer validates shapes. */
export type JsonBody = Record<string, unknown>;

export type HttpMethod = "GET" | "POST";

export interface GenericRequestParams {
  /** HTTP method (defaults to POST). */
  method?: HttpMethod;
  /** Endpoint path after the base URL, e.g. "messages/batches" or "files". */
  path: string;
  /** JSON request body (POST only). */
  body?: JsonBody;
}

/**
 * Anthropic responses are JSON objects (or, for listings, an object whose `data`
 * field is an array). We keep response types broad (`unknown`) and pass results
 * through untouched, since the tool layer serializes them verbatim for the agent.
 */
export type AnthropicRecord = Record<string, unknown>;

/* -------------------------------------------------------------------------- */
/* Client                                                                      */
/* -------------------------------------------------------------------------- */

export class AnthropicClient {
  private readonly cfg: Config;

  constructor(cfg: Config) {
    this.cfg = cfg;
  }

  /** Messages API: POST /messages. */
  messages(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/messages", body);
  }

  /** Token counting: POST /messages/count_tokens. */
  countTokens(body: JsonBody): Promise<unknown> {
    return this.request<unknown>("POST", "/messages/count_tokens", body);
  }

  /** List available models: GET /models. */
  models(): Promise<unknown> {
    return this.request<unknown>("GET", "/models");
  }

  /** Retrieve a single model: GET /models/{id}. */
  model(id: string): Promise<unknown> {
    const safe = encodeURIComponent(id);
    return this.request<unknown>("GET", `/models/${safe}`);
  }

  /**
   * Generic passthrough to ANY Anthropic endpoint not covered by a dedicated
   * method (e.g. /messages/batches, /files [needs anthropic-beta]). `path` is
   * the segment after the base URL; a leading slash and an optional leading
   * "v1/" are stripped.
   */
  requestEndpoint(p: GenericRequestParams): Promise<unknown> {
    const method = p.method ?? "POST";
    const path = "/" + p.path.replace(/^\/+/, "").replace(/^v1\//, "");
    return this.request<unknown>(method, path, p.body);
  }

  /* ----------------------------- internals ------------------------------- */

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "x-api-key": this.cfg.apiKey,
      "anthropic-version": this.cfg.version,
      "content-type": "application/json",
      accept: "application/json",
    };
    if (this.cfg.beta) {
      headers["anthropic-beta"] = this.cfg.beta;
    }
    return headers;
  }

  private async request<T>(
    method: HttpMethod,
    path: string,
    body?: JsonBody,
  ): Promise<T> {
    const url = `${this.cfg.baseUrl}${path}`;
    const headers = this.buildHeaders();
    const serializedBody =
      method === "POST" && body !== undefined ? JSON.stringify(body) : undefined;

    return withRetry(
      async () => {
        logger.debug("anthropic request", { method, path });

        let response: Response;
        try {
          response = await withTimeout(
            `anthropic ${method} ${path}`,
            this.cfg.timeoutMs,
            (signal) =>
              fetch(url, {
                method,
                signal,
                headers,
                ...(serializedBody !== undefined ? { body: serializedBody } : {}),
              }),
          );
        } catch (err) {
          if (err instanceof AnthropicError) {
            throw err;
          }
          // AbortError from the timeout helper, or a network failure.
          if (err instanceof Error && err.name === "AbortError") {
            throw new AnthropicTimeoutError(
              `Request to ${path} timed out after ${this.cfg.timeoutMs}ms.`,
              { cause: err },
            );
          }
          throw new AnthropicError(
            `Network error contacting Anthropic ${path}: ${
              err instanceof Error ? err.message : String(err)
            }`,
            "network_error",
            { cause: err },
          );
        }

        const parsed = await this.parseBody(response);

        // 1) Non-2xx → map to a typed HTTP error.
        if (!response.ok) {
          throw mapHttpError(response.status, parsed);
        }

        // 2) Error-in-200: a body whose top-level `type` is "error".
        if (
          parsed &&
          typeof parsed === "object" &&
          !Array.isArray(parsed) &&
          (parsed as Record<string, unknown>).type === "error"
        ) {
          throw mapHttpError(response.status, parsed);
        }

        logger.debug("anthropic response", {
          method,
          path,
          status: response.status,
        });
        return parsed as T;
      },
      {
        maxRetries: this.cfg.maxRetries,
        isRetryable: (err) =>
          err instanceof AnthropicError &&
          (err.code === "rate_limit_error" ||
            err.code === "server_error" ||
            err.code === "timeout_error" ||
            err.code === "network_error"),
      },
    );
  }

  private async parseBody(response: Response): Promise<unknown> {
    const text = await response.text();
    if (text.length === 0) {
      return undefined;
    }
    try {
      return JSON.parse(text);
    } catch {
      // Non-JSON body (rare); surface the raw text so error mapping can use it.
      return text;
    }
  }
}
