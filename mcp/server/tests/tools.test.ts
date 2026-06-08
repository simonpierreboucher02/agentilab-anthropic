import { describe, expect, it, vi } from "vitest";

import {
  handleMessages,
  handleCountTokens,
  handleModels,
} from "../src/tools.js";
import type { AnthropicClient } from "../src/anthropic-client.js";

const API_KEY = "sk-ant-api03-secretKey1234567890ABCDEFGHIJKLMNOPQRSTUV";

const MESSAGES_RESPONSE = {
  id: "msg_1",
  type: "message",
  role: "assistant",
  model: "claude-haiku-4-5",
  content: [{ type: "text", text: "Hi!" }],
  stop_reason: "end_turn",
  usage: { input_tokens: 1, output_tokens: 1 },
};

const COUNT_RESPONSE = { input_tokens: 7 };

const MODELS_RESPONSE = {
  data: [
    {
      id: "claude-haiku-4-5",
      display_name: "Claude Haiku 4.5",
      type: "model",
    },
  ],
};

function mockClient(overrides: Partial<AnthropicClient> = {}): AnthropicClient {
  return {
    messages: vi.fn().mockResolvedValue(MESSAGES_RESPONSE),
    countTokens: vi.fn().mockResolvedValue(COUNT_RESPONSE),
    models: vi.fn().mockResolvedValue(MODELS_RESPONSE),
    model: vi
      .fn()
      .mockResolvedValue({ id: "claude-haiku-4-5", type: "model" }),
    requestEndpoint: vi.fn().mockResolvedValue({}),
    ...overrides,
  } as unknown as AnthropicClient;
}

describe("handleMessages", () => {
  it("returns MCP text content on success", async () => {
    const client = mockClient();
    const result = await handleMessages(client, {
      model: "claude-haiku-4-5",
      max_tokens: 16,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.type).toBe("text");
    expect(result.content[0]?.text).toContain("Hi!");
    expect(client.messages).toHaveBeenCalledWith(
      expect.objectContaining({ model: "claude-haiku-4-5" }),
    );
  });

  it("surfaces a validation error (isError true) for missing messages and does not call the client", async () => {
    const client = mockClient();
    const result = await handleMessages(client, {} as never);

    expect(result.isError).toBe(true);
    expect(result.content[0]?.type).toBe("text");
    expect(client.messages).not.toHaveBeenCalled();
  });

  it("never includes the API key in tool output", async () => {
    const client = mockClient({
      messages: vi
        .fn()
        .mockRejectedValue(
          new Error(`boom with x-api-key: ${API_KEY}`),
        ) as never,
    });

    const result = await handleMessages(client, {
      model: "claude-haiku-4-5",
      max_tokens: 16,
      messages: [{ role: "user", content: "hi" }],
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(API_KEY);
  });
});

describe("handleCountTokens", () => {
  it("returns MCP text content on success and forwards the default model", async () => {
    const client = mockClient();
    const result = await handleCountTokens(client, {
      messages: [{ role: "user", content: "hello" }],
    });

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.text).toContain("input_tokens");
    expect(client.countTokens).toHaveBeenCalledWith(
      expect.objectContaining({ model: "claude-haiku-4-5" }),
    );
  });

  it("surfaces a validation error for missing messages", async () => {
    const client = mockClient();
    const result = await handleCountTokens(client, {} as never);

    expect(result.isError).toBe(true);
    expect(client.countTokens).not.toHaveBeenCalled();
  });
});

describe("handleModels", () => {
  it("lists models when no model id is given", async () => {
    const client = mockClient();
    const result = await handleModels(client, {});

    expect(result.isError).toBeFalsy();
    expect(result.content[0]?.text).toContain("claude-haiku-4-5");
    expect(client.models).toHaveBeenCalledTimes(1);
    expect(client.model).not.toHaveBeenCalled();
  });

  it("retrieves a single model when a model id is given", async () => {
    const client = mockClient();
    const result = await handleModels(client, { model: "claude-haiku-4-5" });

    expect(result.isError).toBeFalsy();
    expect(client.model).toHaveBeenCalledWith("claude-haiku-4-5");
    expect(client.models).not.toHaveBeenCalled();
  });
});
