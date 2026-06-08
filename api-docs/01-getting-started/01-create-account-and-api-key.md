# Create an account and API key

## 1. Sign up

Create an account at the **[Anthropic Console](https://console.anthropic.com/)**. You'll need an email address; some features require adding billing/credits.

## 2. Add credits / billing

API usage is pay-as-you-go (or via a committed plan). In the Console, go to **Plans & Billing** and add a payment method or prepaid credits. Without credits, requests fail with a billing/permission error.

## 3. Create an API key

1. Open the Console → **API Keys** (under Settings).
2. Click **Create Key**.
3. Name it (e.g. `dev-laptop`, `prod-backend`).
4. Copy the key immediately — it's shown **only once** and looks like `sk-ant-...`.

> Treat the key like a password. Anyone with it can spend your credits.

## 4. Store it as an environment variable

**macOS / Linux:**

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
# Persist it:
echo 'export ANTHROPIC_API_KEY="sk-ant-..."' >> ~/.zshrc
```

**Windows (PowerShell):**

```powershell
setx ANTHROPIC_API_KEY "sk-ant-..."
```

Or use a `.env` file (and add `.env` to `.gitignore`). See [04-environment-variables.md](04-environment-variables.md).

## 5. Verify it works

```bash
curl https://api.anthropic.com/v1/models \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01"
```

A JSON list of models means your key is valid.

## Key hygiene

- Use **separate keys** per environment (dev/staging/prod) and per app.
- **Rotate** keys periodically and immediately if one leaks.
- Restrict keys to **workspaces** to scope access.
- Never commit keys; never ship them in frontend/mobile bundles. Proxy through a backend — see [05-production-patterns/04-security-and-keys.md](../05-production-patterns/04-security-and-keys.md).

## Organization / Admin

Organization owners can manage workspaces, members, and keys programmatically via the **Admin API** (`/v1/organizations/...`) using a separate **Admin API key**. See [02-api-reference/12-all-endpoints.md](../02-api-reference/12-all-endpoints.md).
