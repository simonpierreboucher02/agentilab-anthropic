import { describe, expect, it } from "vitest";

import { messagesInputSchema } from "../src/schemas/messages.schema.js";
import { countTokensInputSchema } from "../src/schemas/count-tokens.schema.js";
import { modelsInputSchema } from "../src/schemas/models.schema.js";
import { requestInputSchema } from "../src/schemas/request.schema.js";

describe("messagesInputSchema", () => {
  it("defaults model to claude-haiku-4-5 and max_tokens to 1024", () => {
    const parsed = messagesInputSchema.parse({
      messages: [{ role: "user", content: "hi" }],
    });
    expect(parsed.model).toBe("claude-haiku-4-5");
    expect(parsed.max_tokens).toBe(1024);
  });

  it("requires at least one message", () => {
    expect(messagesInputSchema.safeParse({}).success).toBe(false);
    expect(messagesInputSchema.safeParse({ messages: [] }).success).toBe(false);
  });

  it("rejects an invalid role", () => {
    expect(
      messagesInputSchema.safeParse({
        messages: [{ role: "system", content: "hi" }],
      }).success,
    ).toBe(false);
  });

  it("accepts array content blocks", () => {
    const parsed = messagesInputSchema.parse({
      messages: [
        { role: "user", content: [{ type: "text", text: "hi" }] },
      ],
    });
    expect(Array.isArray(parsed.messages[0]?.content)).toBe(true);
  });

  it("accepts a system string and passes through extra fields", () => {
    const parsed = messagesInputSchema.parse({
      messages: [{ role: "user", content: "hi" }],
      system: "be brief",
      metadata: { user_id: "u1" },
    });
    expect(parsed.system).toBe("be brief");
    expect((parsed as Record<string, unknown>).metadata).toEqual({
      user_id: "u1",
    });
  });
});

describe("countTokensInputSchema", () => {
  it("defaults model to claude-haiku-4-5", () => {
    const parsed = countTokensInputSchema.parse({
      messages: [{ role: "user", content: "hello" }],
    });
    expect(parsed.model).toBe("claude-haiku-4-5");
  });

  it("fails when messages are missing", () => {
    expect(countTokensInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("modelsInputSchema", () => {
  it("accepts an empty object (list mode)", () => {
    const parsed = modelsInputSchema.parse({});
    expect(parsed.model).toBeUndefined();
  });

  it("accepts a model id", () => {
    expect(modelsInputSchema.parse({ model: "claude-haiku-4-5" }).model).toBe(
      "claude-haiku-4-5",
    );
  });
});

describe("requestInputSchema", () => {
  it("defaults method to POST", () => {
    const parsed = requestInputSchema.parse({ path: "messages/batches" });
    expect(parsed.method).toBe("POST");
  });

  it("strips a leading slash and 'v1/' prefix", () => {
    expect(requestInputSchema.parse({ path: "/v1/files" }).path).toBe("files");
  });

  it("rejects a path with a query string", () => {
    expect(
      requestInputSchema.safeParse({ path: "files?limit=10" }).success,
    ).toBe(false);
  });

  it("fails when path is missing", () => {
    expect(requestInputSchema.safeParse({}).success).toBe(false);
  });
});
