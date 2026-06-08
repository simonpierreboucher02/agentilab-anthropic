/**
 * Barrel module for all Anthropic (Claude) MCP tools.
 *
 * Each tool module exports:
 *   - `handle<Name>(client, args)` — a pure, testable handler that validates
 *     input, calls the Anthropic client, and returns MCP tool content (or a
 *     redacted `toToolError` result on failure).
 *   - `register(server, client)` — binds the tool onto an McpServer instance.
 *
 * Import the pure handlers from here for unit testing, and the `register`
 * functions (via ./server.ts) when assembling the live server.
 */

export {
  handleMessages,
  register as registerMessages,
} from "./tools/anthropic-messages.js";
export {
  handleCountTokens,
  register as registerCountTokens,
} from "./tools/anthropic-count-tokens.js";
export {
  handleModels,
  register as registerModels,
} from "./tools/anthropic-models.js";
export {
  handleRequest,
  register as registerRequest,
} from "./tools/anthropic-request.js";
