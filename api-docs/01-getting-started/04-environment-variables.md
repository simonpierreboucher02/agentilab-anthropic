# Environment variables

Never hardcode your API key. Read it from the environment so it stays out of source code, logs, and version control.

## The key variable

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Your secret key. Both SDKs read it automatically. |
| `ANTHROPIC_BASE_URL` | Override the base URL (proxies, gateways). Optional. |
| `ANTHROPIC_AUTH_TOKEN` | OAuth bearer token (alternative to the key). Optional. |

## Setting it

**Shell (macOS/Linux):**

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

**Persist (zsh):**

```bash
echo 'export ANTHROPIC_API_KEY="sk-ant-..."' >> ~/.zshrc && source ~/.zshrc
```

**Windows PowerShell:**

```powershell
setx ANTHROPIC_API_KEY "sk-ant-..."
```

## Using a `.env` file

Create `.env` (and add it to `.gitignore`):

```
ANTHROPIC_API_KEY=sk-ant-...
```

**Python** (`pip install python-dotenv`):

```python
import os
from dotenv import load_dotenv
from anthropic import Anthropic

load_dotenv()
client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
```

**Node.js** (Node 20.6+ has built-in `--env-file`):

```bash
node --env-file=.env app.js
```

Or with the `dotenv` package:

```typescript
import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads process.env.ANTHROPIC_API_KEY
```

## Reading the key explicitly

The SDKs auto-read `ANTHROPIC_API_KEY`, but you can pass it explicitly:

```python
client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
```

```typescript
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
```

## .gitignore

```
.env
.env.*
!.env.example
```

Commit a `.env.example` with placeholder values so teammates know which variables to set:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

## Production

Don't ship `.env` files to production. Use your platform's secrets manager:

- AWS Secrets Manager / SSM Parameter Store
- GCP Secret Manager
- Vault, Doppler, 1Password, etc.
- Container/orchestrator secrets (Kubernetes Secrets, ECS task secrets)
