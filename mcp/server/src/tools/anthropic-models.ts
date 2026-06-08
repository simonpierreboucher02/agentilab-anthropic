// registerTool signature may vary by SDK version; adjust if needed.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnthropicClient } from "../anthropic-client.js";
import {
  modelsInputSchema,
  modelsInputRawShape,
} from "../schemas/models.schema.js";
import { validateInput } from "../utils/validation.js";
import { toToolContent } from "../utils/format.js";
import { toToolError } from "../errors.js";

const DESCRIPTION = [
  "List available Claude models (GET /models) or retrieve a single one (GET /models/{id}).",
  "Omit `model` to list all models your key can access; provide `model` (e.g. 'claude-haiku-4-5')",
  "to retrieve that model's metadata (id, display_name, created_at). This endpoint is FREE.",
].join(" ");

export async function handleModels(client: AnthropicClient, args: unknown) {
  try {
    const params = validateInput(modelsInputSchema, args, "anthropic_models");
    const result = params.model
      ? await client.model(params.model)
      : await client.models();
    return toToolContent(
      result,
      params.model ? `model "${params.model}"` : "models list",
    );
  } catch (err) {
    return toToolError(err);
  }
}

export function register(server: McpServer, client: AnthropicClient): void {
  server.registerTool(
    "anthropic_models",
    {
      description: DESCRIPTION,
      inputSchema: modelsInputRawShape,
    },
    (args: unknown) => handleModels(client, args),
  );
}
