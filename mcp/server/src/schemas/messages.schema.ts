import { z } from "zod";
import {
  modelField,
  temperatureField,
  messagesField,
  systemField,
} from "./common.js";

/**
 * Input schema for the Anthropic Messages endpoint (POST /messages).
 * `max_tokens` is REQUIRED by the API. Extra fields are passed through verbatim.
 */
export const messagesInputSchema = z
  .object({
    model: modelField(
      "claude-haiku-4-5",
      "Claude model id, e.g. 'claude-haiku-4-5' (cheap default), 'claude-sonnet-4-6', 'claude-opus-4-8'.",
    ),
    max_tokens: z.coerce
      .number()
      .int("max_tokens must be an integer")
      .min(1, "max_tokens must be >= 1")
      .default(1024)
      .describe(
        "REQUIRED by the API: maximum number of tokens to generate (defaults to 1024).",
      ),
    messages: messagesField(),
    system: systemField(),
    temperature: temperatureField(),
    top_p: z.coerce
      .number()
      .min(0)
      .max(1)
      .optional()
      .describe("Nucleus sampling probability mass 0-1. Optional."),
    top_k: z.coerce
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Only sample from the top K options for each token. Optional."),
    stop_sequences: z
      .array(z.string())
      .optional()
      .describe("Custom sequences that will stop generation. Optional."),
    tools: z
      .array(z.unknown())
      .optional()
      .describe("Tool definitions for tool use. Optional."),
    tool_choice: z
      .unknown()
      .optional()
      .describe(
        "How the model should use tools, e.g. { type: 'auto' } or { type: 'tool', name }. Optional.",
      ),
    thinking: z
      .unknown()
      .optional()
      .describe(
        "Extended thinking config, e.g. { type: 'enabled', budget_tokens: 1024 }. Optional.",
      ),
  })
  .passthrough();

export type MessagesInput = z.infer<typeof messagesInputSchema>;
export const messagesInputRawShape = messagesInputSchema.shape;
