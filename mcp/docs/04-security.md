# 04 — Security

The Anthropic MCP server handles a sensitive credential (`ANTHROPIC_API_KEY`) and produces model output that must be treated as untrusted. This page covers how the server protects secrets and how you should operate it.

---

## Secret handling

| Control | Behavior |
|---------|----------|
| Key source | `ANTHROPIC_API_KEY` is read **only** from the environment. It is never accepted as a tool argument. |
| Transport | Sent as the `x-api-key` header to `https://api.anthropic.com` over TLS. |
| Redaction | Any `sk-ant-...` token and any `x-api-key` header value is **redacted** in logs and error messages. |
| No echo | The key is never returned in a tool response or surfaced to the model. |

### Redaction example

A log line that would contain the key is emitted as:

```
[error] request failed: x-api-key=sk-ant-**REDACTED** path=/messages status=401
```

Even at `LOG_LEVEL=debug`, the key remains masked.

---

## Operational practices

- **Never hardcode keys.** Use environment variables or your client's `env` block. Use the placeholder `your_api_key_here` in shared configs.
- **Never commit** `claude_desktop_config.json` or `.env` files containing a real key. Add them to `.gitignore`.
- **Rotate keys** if one is exposed: revoke at https://console.anthropic.com and issue a new one.
- **Scope by environment.** Use distinct keys for dev/staging/prod so you can revoke and track spend independently.
- **Least privilege.** Run the server as a non-privileged user; it needs only outbound HTTPS to the API base URL.

---

## Treat model output as untrusted

Claude's responses (and especially tool-use arguments) are **data, not commands**:

- Do not pass model output to `eval`, a shell, or SQL without validation.
- When Claude requests a tool (`tool_use`), validate the arguments against your own schema before executing.
- Beware **prompt injection**: content from documents, web pages, or tool results may try to manipulate the model. Keep system instructions authoritative and sanitize untrusted inputs.

---

## Network & transport

- All API traffic is HTTPS. Do not disable TLS verification.
- If routing through `ANTHROPIC_API_BASE_URL` (proxy/gateway), ensure that hop is also TLS and trusted — it can see your key.

---

## Logging hygiene

- Default `LOG_LEVEL=info`. Use `debug` only transiently.
- Ship logs to a store with access controls. Even with redaction, treat logs as sensitive (they may contain prompt/response content).
- Be mindful that prompt and completion text in logs may contain user PII.

---

## Checklist

- [ ] `ANTHROPIC_API_KEY` set via env, never in code or VCS.
- [ ] Config files with secrets are git-ignored.
- [ ] Key rotation procedure documented.
- [ ] Tool-use arguments validated before execution.
- [ ] Logs access-controlled; `debug` off in production.
- [ ] TLS verification enabled end to end.

> Verification needed: confirm current key-management guidance with https://docs.anthropic.com/en/api
