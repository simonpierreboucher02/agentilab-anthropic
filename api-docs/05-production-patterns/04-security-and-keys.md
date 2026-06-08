# Security & API keys

Your API key is a spending credential. Protect it like a password.

## Golden rule: keep the key on the server

**Never** put `ANTHROPIC_API_KEY` in:

- Frontend/browser JavaScript bundles
- Mobile apps (extractable from binaries)
- Public repos / commit history
- Client-side config files shipped to users

Anyone who gets the key can run up your bill.

```mermaid
flowchart LR
    Browser -->|no key| Backend
    Backend -->|x-api-key| Anthropic
    style Backend fill:#dff
```

## Use a backend proxy

The browser calls **your** server; your server holds the key and calls Anthropic. Validate input, pin the model, cap `max_tokens`, and add auth. See [03-code-examples/05-node-express-backend.md](../03-code-examples/05-node-express-backend.md).

## Store keys in secrets management

- Local dev: `.env` file (git-ignored) or shell env var.
- Production: AWS Secrets Manager / SSM, GCP Secret Manager, Vault, Doppler, Kubernetes Secrets.
- Inject at runtime as environment variables; don't bake into images.

## Key hygiene

| Practice | Why |
|---|---|
| One key per app/environment | Limits blast radius; easier rotation |
| Scope keys to workspaces | Restrict what a key can touch and spend |
| Rotate periodically | Reduces exposure window |
| Rotate immediately on leak | Revoke compromised key in the Console |
| Set spend limits / alerts | Catch abuse early |
| Never log the key | Logs leak |

## Don't send two credentials

Send either `x-api-key` **or** `Authorization: Bearer <oauth-token>` — not both. The API rejects requests carrying both.

## Validate and constrain requests (server side)

- Reject malformed `messages` arrays.
- Cap conversation length and per-message size.
- Pin `model` (or allow only an allowlist).
- Set `max_tokens` server-side, not from client input.
- Rate-limit per authenticated user to protect spend.

## Abuse tracking

Pass an opaque user identifier in `metadata` so Anthropic's safety systems can act per-user without you sending PII:

```json
"metadata": { "user_id": "hashed-user-123" }
```

Use a hashed/opaque ID, not an email or real name.

## Handling user data

- Don't store secrets/PII in prompt-caching context or memory unnecessarily.
- Follow your data-retention and privacy obligations (GDPR/CCPA).
- Strip sensitive data before sending if it isn't needed for the task.

## Incident response

If a key leaks: revoke it in the Console immediately, rotate to a new key, audit usage/cost reports for the exposure window, and update your secret store.
