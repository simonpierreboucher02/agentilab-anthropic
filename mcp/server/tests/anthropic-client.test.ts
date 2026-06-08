import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AnthropicClient } from "../src/anthropic-client.js";
import {
  AnthropicAuthError,
  AnthropicError,
  AnthropicRateLimitError,
  AnthropicTimeoutError,
} from "../src/errors.js";

const API_KEY = "sk-ant-api03-secretKey1234567890ABCDEFGHIJKLMNOPQRSTUV";
const BASE_URL = "https://api.anthropic.com/v1";
const VERSION = "2023-06-01";

const CONFIG = {
  apiKey: API_KEY,
  baseUrl: BASE_URL,
  version: VERSION,
  timeoutMs: 50,
  maxRetries: 2,
} as const;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const MESSAGES_RESPONSE = {
  id: "msg_123",
  type: "message",
  role: "assistant",
  model: "claude-haiku-4-5",
  content: [{ type: "text", text: "Hello there!" }],
  stop_reason: "end_turn",
  stop_sequence: null,
  usage: { input_tokens: 5, output_tokens: 3 },
};

describe("AnthropicClient", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("parses a successful message (content + usage)", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, MESSAGES_RESPONSE));

    const client = new AnthropicClient(CONFIG);
    const result = (await client.messages({
      model: "claude-haiku-4-5",
      max_tokens: 16,
      messages: [{ role: "user", content: "hi" }],
    })) as typeof MESSAGES_RESPONSE;

    expect(result.id).toBe("msg_123");
    expect(result.content[0]?.text).toBe("Hello there!");
    expect(result.usage.output_tokens).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends a POST with JSON body and x-api-key + anthropic-version headers", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, MESSAGES_RESPONSE));

    const client = new AnthropicClient(CONFIG);
    await client.messages({
      model: "claude-haiku-4-5",
      max_tokens: 16,
      messages: [{ role: "user", content: "hi" }],
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(init?.method).toBe("POST");

    const headers = init?.headers as Record<string, string>;
    expect(headers["x-api-key"]).toBe(API_KEY);
    expect(headers["anthropic-version"]).toBe(VERSION);
    expect(headers["content-type"]).toBe("application/json");
    // No beta flag configured → header must be absent.
    expect(headers["anthropic-beta"]).toBeUndefined();

    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.model).toBe("claude-haiku-4-5");
  });

  it("sends the anthropic-beta header only when configured", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, MESSAGES_RESPONSE));

    const client = new AnthropicClient({
      ...CONFIG,
      beta: "files-api-2025-04-14",
    });
    await client.messages({
      model: "claude-haiku-4-5",
      max_tokens: 16,
      messages: [{ role: "user", content: "hi" }],
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    const headers = init?.headers as Record<string, string>;
    expect(headers["anthropic-beta"]).toBe("files-api-2025-04-14");
  });

  it("maps HTTP 401 to AnthropicAuthError and never leaks the sk-ant- key", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, {
        type: "error",
        error: {
          type: "authentication_error",
          message: `invalid x-api-key: ${API_KEY}`,
        },
        request_id: "req_abc",
      }),
    );

    const client = new AnthropicClient(CONFIG);
    let captured: unknown;
    try {
      await client.messages({
        model: "claude-haiku-4-5",
        max_tokens: 16,
        messages: [{ role: "user", content: "hi" }],
      });
    } catch (err) {
      captured = err;
    }

    expect(captured).toBeInstanceOf(AnthropicAuthError);
    // The thrown error (and its serialized form) must never contain the key.
    const serialized = JSON.stringify({
      message: (captured as Error).message,
      stack: (captured as Error).stack,
      err: captured,
      details: (captured as AnthropicError).details,
    });
    expect(serialized).not.toContain(API_KEY);
  });

  it("retries HTTP 429 and throws AnthropicRateLimitError after maxRetries", async () => {
    const rateLimited = () =>
      jsonResponse(429, {
        type: "error",
        error: { type: "rate_limit_error", message: "Rate limit reached" },
      });
    // maxRetries = 2 → initial attempt + 2 retries = 3 total calls.
    fetchMock
      .mockResolvedValueOnce(rateLimited())
      .mockResolvedValueOnce(rateLimited())
      .mockResolvedValueOnce(rateLimited());

    const client = new AnthropicClient(CONFIG);
    await expect(
      client.messages({
        model: "claude-haiku-4-5",
        max_tokens: 16,
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(AnthropicRateLimitError);
    expect(fetchMock).toHaveBeenCalledTimes(CONFIG.maxRetries + 1);
  });

  it("throws AnthropicTimeoutError when the request aborts", async () => {
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      return new Promise((_resolve, reject) => {
        const signal = init?.signal;
        if (signal) {
          signal.addEventListener("abort", () => {
            const err = new Error("aborted");
            err.name = "AbortError";
            reject(err);
          });
        }
      });
    });

    const client = new AnthropicClient({ ...CONFIG, maxRetries: 0 });
    await expect(
      client.messages({
        model: "claude-haiku-4-5",
        max_tokens: 16,
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(AnthropicTimeoutError);
  });

  it("counts tokens via the /messages/count_tokens path", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { input_tokens: 9 }));

    const client = new AnthropicClient(CONFIG);
    await client.countTokens({
      model: "claude-haiku-4-5",
      messages: [{ role: "user", content: "hello" }],
    });

    const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(calledUrl).toBe(`${BASE_URL}/messages/count_tokens`);
  });

  it("lists models via GET (no body)", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        data: [
          {
            id: "claude-haiku-4-5",
            display_name: "Claude Haiku 4.5",
            type: "model",
          },
        ],
      }),
    );

    const client = new AnthropicClient(CONFIG);
    await client.models();

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(init?.method).toBe("GET");
    expect(init?.body).toBeUndefined();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${BASE_URL}/models`);
  });

  it("treats a 2xx body with type 'error' as an error", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        type: "error",
        error: { type: "api_error", message: "something went wrong" },
      }),
    );

    const client = new AnthropicClient({ ...CONFIG, maxRetries: 0 });
    await expect(
      client.messages({
        model: "claude-haiku-4-5",
        max_tokens: 16,
        messages: [{ role: "user", content: "hi" }],
      }),
    ).rejects.toBeInstanceOf(AnthropicError);
  });
});
