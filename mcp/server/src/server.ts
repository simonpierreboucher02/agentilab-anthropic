/**
 * MCP server assembly.
 *
 * NOTE: MCP SDK import paths may differ by @modelcontextprotocol/sdk version;
 * adjust imports if your installed version differs.
 *
 * Tool-module convention (followed by src/tools/*):
 *   Each tool module exports a `register(server: McpServer, client: AnthropicClient)`
 *   function that registers exactly one tool on the provided server instance.
 *   This file imports those `register` functions and invokes each one.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { AnthropicClient } from "./anthropic-client.js";
import { logger } from "./logger.js";

import { register as registerMessages } from "./tools/anthropic-messages.js";
import { register as registerCountTokens } from "./tools/anthropic-count-tokens.js";
import { register as registerModels } from "./tools/anthropic-models.js";
import { register as registerRequest } from "./tools/anthropic-request.js";

export const SERVER_NAME = "anthropic-mcp";
export const SERVER_VERSION = "1.0.0";

/**
 * Create and configure an {@link McpServer} with all Anthropic tools registered
 * against the supplied client.
 */
export function createServer(client: AnthropicClient): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Each register() attaches one tool to the server.
  registerMessages(server, client);
  registerCountTokens(server, client);
  registerModels(server, client);
  registerRequest(server, client);

  logger.info("tools registered", {
    server: SERVER_NAME,
    version: SERVER_VERSION,
    tools: [
      "anthropic_messages",
      "anthropic_count_tokens",
      "anthropic_models",
      "anthropic_request",
    ],
  });

  return server;
}
