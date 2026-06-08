# All endpoints

Complete catalog of Claude API endpoints. Base URL: `https://api.anthropic.com`. All require `x-api-key` and `anthropic-version: 2023-06-01`. Beta endpoints additionally require `anthropic-beta`.

## Messages

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v1/messages` | Generate a response (core endpoint). |
| `POST` | `/v1/messages/count_tokens` | Count input tokens without generating. |

## Message Batches

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v1/messages/batches` | Create an async batch (50% off). |
| `GET` | `/v1/messages/batches` | List batches. |
| `GET` | `/v1/messages/batches/{id}` | Retrieve a batch (status/counts). |
| `GET` | `/v1/messages/batches/{id}/results` | Stream results (JSONL). |
| `POST` | `/v1/messages/batches/{id}/cancel` | Cancel a batch. |
| `DELETE` | `/v1/messages/batches/{id}` | Delete a batch. |

## Models

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/v1/models` | List available models. |
| `GET` | `/v1/models/{id}` | Get model details/capabilities. |

## Files (beta — `anthropic-beta: files-api-2025-04-14`)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v1/files` | Upload a file. |
| `GET` | `/v1/files` | List files. |
| `GET` | `/v1/files/{id}` | Get file metadata. |
| `GET` | `/v1/files/{id}/content` | Download file content. |
| `DELETE` | `/v1/files/{id}` | Delete a file. |

## Admin API (`/v1/organizations/...` — requires an Admin API key)

Organization/workspace/member/key management. Mentioned briefly here; see the official docs for full schemas.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/v1/organizations/me` | Org info. |
| `GET` | `/v1/organizations/users` | List org members. |
| `GET` | `/v1/organizations/workspaces` | List workspaces. |
| `POST` | `/v1/organizations/workspaces` | Create a workspace. |
| `GET` | `/v1/organizations/api_keys` | List API keys. |
| `GET` | `/v1/organizations/usage_report/messages` | Usage reporting. |
| `GET` | `/v1/organizations/cost_report` | Cost reporting. |

> The Admin API uses a separate **Admin key** (created by an org owner), not your regular `x-api-key`. Verification needed: confirm full Admin endpoint list at https://docs.anthropic.com/en/api/administration-api

## Managed Agents (beta)

Anthropic also offers a server-managed agents surface (`/v1/agents`, `/v1/sessions`, `/v1/environments`, etc.) under the `managed-agents-*` beta header. That is a separate product from the core Messages API and is out of scope for this reference — see the official Managed Agents docs.

## Provider variants

The same Messages API is available through:

- **Amazon Bedrock** — `anthropic.`-prefixed model IDs, AWS auth.
- **Google Vertex AI** — Vertex auth and model naming.
- **Claude Platform on AWS** — bare model IDs, SigV4 auth, full parity.

> Verification needed: confirm the full endpoint catalog at https://docs.anthropic.com/en/api
