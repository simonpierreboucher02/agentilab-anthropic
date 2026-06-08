import { z } from "zod";
import { modelField, messagesField, systemField } from "./common.js";

/**
 * Input schema for the Anthropic token-counting endpoint
 * (POST /messages/count_tokens). Mirrors the Messages input minus generation
 * parameters. Extra fields are passed through verbatim.
 */
export const countTokensInputSchema = z
  .object({
    model: modelField(
      "claude-haiku-4-5",
      "Claude model id to count tokens for, e.g. 'claude-haiku-4-5' (cheap default).",
    ),
    messages: messagesField(),
    system: systemField(),
    tools: z
      .array(z.unknown())
      .optional()
      .describe("Tool definitions included in the token count. Optional."),
  })
  .passthrough();

export type CountTokensInput = z.infer<typeof countTokensInputSchema>;
export const countTokensInputRawShape = countTokensInputSchema.shape;
