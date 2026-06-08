/**
 * Configuration loading for the Anthropic (Claude) MCP server.
 *
 * Reads runtime configuration from environment variables. `loadConfig()` throws
 * a clear error when the required `ANTHROPIC_API_KEY` is missing so that startup
 * fails fast with an actionable message.
 */

export type Config = {
  apiKey: string;
  baseUrl: string;
  version: string;
  beta?: string;
  timeoutMs: number;
  maxRetries: number;
};

const DEFAULT_BASE_URL = "https://api.anthropic.com/v1";
const DEFAULT_VERSION = "2023-06-01";
const DEFAULT_TIMEOUT_MS = 60000;
const DEFAULT_MAX_RETRIES = 3;

/**
 * Parse a non-negative integer from an environment variable, falling back to a
 * default when unset or invalid (non-numeric / negative).
 */
function parseIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    throw new Error(
      `Invalid value for ${name}: "${raw}". Expected a non-negative integer.`,
    );
  }
  return parsed;
}

/**
 * Load and validate configuration from the process environment.
 *
 * @throws Error when `ANTHROPIC_API_KEY` is missing/empty.
 */
export function loadConfig(): Config {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Missing required environment variable ANTHROPIC_API_KEY. " +
        "Set it to your Anthropic API key (see .env.example).",
    );
  }

  const baseUrlRaw = process.env.ANTHROPIC_API_BASE_URL?.trim();
  const baseUrl =
    baseUrlRaw && baseUrlRaw.length > 0 ? baseUrlRaw : DEFAULT_BASE_URL;
  // Normalize: strip a single trailing slash so endpoint joins are predictable.
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");

  const versionRaw = process.env.ANTHROPIC_VERSION?.trim();
  const version =
    versionRaw && versionRaw.length > 0 ? versionRaw : DEFAULT_VERSION;

  const beta = process.env.ANTHROPIC_BETA?.trim();

  return {
    apiKey,
    baseUrl: normalizedBaseUrl,
    version,
    ...(beta && beta.length > 0 ? { beta } : {}),
    timeoutMs: parseIntEnv("ANTHROPIC_TIMEOUT_MS", DEFAULT_TIMEOUT_MS),
    maxRetries: parseIntEnv("ANTHROPIC_MAX_RETRIES", DEFAULT_MAX_RETRIES),
  };
}
