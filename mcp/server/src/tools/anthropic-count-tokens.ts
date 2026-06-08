// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnthropicClient, JsonBody } from "../anthropic-client.js";
import {
  countTokensInputSchema,
  countTokensInputRawShape,
} from "../schemas/count-tokens.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Count the input tokens a Messages request would use, without generating a response",
  "(POST /messages/count_tokens). Provide `model` (default 'claude-haiku-4-5') and `messages`;",
  "optionally `system` and `tools`. Returns { input_tokens }. Useful for budgeting before a",
  "billed /messages call. This endpoint does not generate output tokens.",
].join(" ");

export async function handleCountTokens(client: AnthropicClient, args: unknown) {
  try {
    const params = validateInput(
      countTokensInputSchema,
      args,
      "anthropic_count_tokens",
    );
    const result = await client.countTokens(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: AnthropicClient): void {
  server.registerTool(
    "anthropic_count_tokens",
    {
      description: DESCRIPTION,
      inputSchema: countTokensInputRawShape,
    },
    (args: unknown) => handleCountTokens(client, args),
  );
}
