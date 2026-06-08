// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnthropicClient } from "../anthropic-client.js";
import {
  requestInputSchema,
  requestInputRawShape,
} from "../schemas/request.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "Generic Anthropic request — call ANY Anthropic v1 endpoint not covered by a dedicated tool.",
  "Provide `path` (segment after the base URL), optional `method` (default 'POST'), and optional",
  "`body`. The x-api-key and anthropic-version headers are added automatically. Examples:",
  "POST 'messages/batches' { requests: [...] }; GET 'messages/batches';",
  "GET 'messages/batches/{id}'; GET 'files' and POST 'files' (these require the anthropic-beta",
  "header — set ANTHROPIC_BETA, e.g. 'files-api-2025-04-14'). Use a dedicated tool when one exists.",
].join(" ");

export async function handleRequest(client: AnthropicClient, args: unknown) {
  try {
    const params = validateInput(requestInputSchema, args, "anthropic_request");
    const result = await client.requestEndpoint({
      method: params.method,
      path: params.path,
      ...(params.body !== undefined ? { body: params.body } : {}),
    });
    return toToolContent(result, `${params.method} "${params.path}"`);
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: AnthropicClient): void {
  server.registerTool(
    "anthropic_request",
    { description: DESCRIPTION, inputSchema: requestInputRawShape },
    (args: unknown) => handleRequest(client, args),
  );
}
