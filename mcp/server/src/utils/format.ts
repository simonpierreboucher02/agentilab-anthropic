/**
 * Shared formatting for tool results so every tool returns consistent,
 * agent-friendly MCP content.
 *
 * Most Anthropic responses are JSON objects (messages, token counts, etc.), so
 * the default behavior is simply to JSON-stringify the result. When a response
 * carries a `data` array that is empty (e.g. a models listing that returned
 * nothing), an explanatory note is added rather than emitting a bare empty array.
 */

export interface ToolTextResult {
  // Index signature keeps this structurally compatible with the MCP SDK's
  // tool-handler return type.
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
}

function hasEmptyDataArray(result: unknown): boolean {
  return (
    typeof result === "object" &&
    result !== null &&
    !Array.isArray(result) &&
    Array.isArray((result as Record<string, unknown>).data) &&
    ((result as Record<string, unknown>).data as unknown[]).length === 0
  );
}

export function toToolContent(result: unknown, context?: string): ToolTextResult {
  if (hasEmptyDataArray(result)) {
    const payload = {
      note:
        `No data was returned${context ? ` for ${context}` : ""}. ` +
        "The request succeeded but the response 'data' array was empty.",
      result,
    };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    };
  }
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
}
