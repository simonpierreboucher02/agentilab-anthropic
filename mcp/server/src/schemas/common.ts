import { z } from "zod";

/**
 * Shared, reusable Zod field builders so every tool validates input the same
 * way. Centralizing these keeps validation robust and consistent across
 * endpoints.
 */

/** A required model identifier with a caller-chosen default. */
export function modelField(def: string, description: string) {
  return z
    .string()
    .min(1, "model is required")
    .default(def)
    .describe(description);
}

/** A bounded sampling temperature (0..1 for Anthropic). */
export function temperatureField() {
  return z.coerce
    .number()
    .min(0, "temperature must be >= 0")
    .max(1, "temperature must be <= 1")
    .optional()
    .describe("Sampling temperature 0-1. Higher is more random. Optional.");
}

/**
 * A single Anthropic message. `content` is accepted either as a plain string or
 * as an array of content blocks (text, image, tool_use, tool_result, etc.); the
 * block shapes are passed through to the API verbatim.
 */
export const anthropicMessageSchema = z.object({
  role: z
    .enum(["user", "assistant"])
    .describe("Message role: 'user' or 'assistant'."),
  content: z
    .union([z.string(), z.array(z.unknown())])
    .describe(
      "Message content: a plain string, or an array of content blocks " +
        "(text, image, tool_use, tool_result, etc.).",
    ),
});

/** The shared `messages` array field used by /messages and /count_tokens. */
export function messagesField() {
  return z
    .array(anthropicMessageSchema)
    .min(1, "at least one message is required")
    .describe("Conversation messages, in order. At least one is required.");
}

/** The shared optional `system` field (string or array of blocks). */
export function systemField() {
  return z
    .union([z.string(), z.array(z.unknown())])
    .optional()
    .describe(
      "System prompt: a string, or an array of system content blocks. Optional.",
    );
}
