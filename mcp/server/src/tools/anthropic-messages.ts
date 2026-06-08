// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnthropicClient, JsonBody } from "../anthropic-client.js";
import {
  messagesInputSchema,
  messagesInputRawShape,
} from "../schemas/messages.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Generate a response via Anthropic's Claude Messages API (POST /messages).",
  "Supports multi-turn chat, tool use, vision (image blocks), and extended thinking.",
  "Provide `model` (default 'claude-haiku-4-5'), `max_tokens` (REQUIRED by the API; defaults to 1024),",
  "and `messages` (a list of {role, content} where content is a string or an array of blocks).",
  "Also supports system, temperature, top_p, top_k, stop_sequences, tools, tool_choice, and thinking.",
  "Returns the assistant content blocks, stop_reason, and token usage. COST NOTE: this makes a real,",
  "BILLED API call; prefer cheap models like 'claude-haiku-4-5' and keep max_tokens small.",
].join(" ");

/**
 * Pure tool handler — validates input, calls the client, and returns MCP tool
 * content. Exported for testing.
 */
export async function handleMessages(client: AnthropicClient, args: unknown) {
  try {
    const params = validateInput(messagesInputSchema, args, "anthropic_messages");
    const result = await client.messages(params as unknown as JsonBody);
    return toToolContent(result, `model "${params.model}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: AnthropicClient): void {
  server.registerTool(
    "anthropic_messages",
    {
      description: DESCRIPTION,
      inputSchema: messagesInputRawShape,
    },
    (args: unknown) => handleMessages(client, args),
  );
}
