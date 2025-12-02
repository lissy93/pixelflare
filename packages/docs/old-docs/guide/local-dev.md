---
title: "Local Development Guide"
---

# Local Development Guide

## Quick Start (Recommended)

If you just want to get started quickly, use these three commands:

```bash
# 1. Install dependencies
pnpm install

# 2. Set up local environment and database
pnpm setup:local

# 3. Start both API and frontend servers
pnpm dev:all
```

Then open **http://localhost:5173** in your browser!

---

## Detailed Setup

### 0. Prerequisites

Ensure you've got [git installed](https://git-scm.com/install/linux) and setup.<br>
You'll then need a Node.js (LTS/v24+) environment with `pnpm`, `wrangler`, and `corepack` installed.

<details>
<summary>Click to see installation instructions</summary>

```bash
# Install nvm (Node Version Manager) if you don't have it
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm -v

# Install and use the latest LTS version of Node.js
nvm install --lts
nvm use --lts
node -v

# Enable Corepack and install pnpm
corepack enable
corepack prepare pnpm@latest --activate
pnpm -v
```

</details>

Then grab the repo and cd into it

```bash
git clone https://github.com/yourusername/pixflare.git
cd pixflare
```

### 1. Install Dependencies

```bash
pnpm install
```

This installs all packages for the API, frontend, consumer, and shared libraries.

### 2. Set Up Local Development

```bash
pnpm setup:local
```

This script automatically:
- ✅ Creates `.dev.vars` with development secrets
- ✅ Applies database migrations to local D1
- ✅ Sets up local storage directories

<details>
<summary>Manual setup (if you prefer)</summary>

**Create `.dev.vars` in root:**
```bash
# .dev.vars
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
API_HASH_SECRET=local-dev-secret-change-in-production
```

**Apply migrations:**
```bash
pnpm migrate:d1:local
```

</details>

### 3. Start Development Servers

**Option A: Start Everything Together (Recommended)**

```bash
pnpm dev:all
```

This starts both the API and frontend in one terminal using `concurrently`.

**Option B: Start Separately**

If you prefer separate terminal windows for easier log viewing:

```bash
# Terminal 1 - API Worker
pnpm dev

# Terminal 2 - Frontend
pnpm dev:frontend

# Terminal 3 - Consumer Worker (optional for variant processing)
pnpm dev:consumer
```

### 4. Access the Application

- **Frontend:** http://localhost:5173
- **API:** http://localhost:8787
- **API Health Check:** http://localhost:8787/health

---

## Development Workflow

### Making Changes

The dev servers use hot reload:
- **API changes** - Auto-reloads via Wrangler
- **Frontend changes** - Auto-reloads via Vite
- **Type changes** - Shared types propagate automatically

### Database Changes

After modifying `packages/database/schema.ts`:

```bash
# Generate migration
cd packages/database
pnpm generate

# Apply locally
cd ../..
pnpm migrate:d1:local
```

### Running Migrations

```bash
# Apply to local D1
pnpm migrate:d1:local

# Apply to remote D1 (production)
pnpm migrate:d1
```

---

## Project Structure

```
pixflare/
├── packages/
│   ├── api/           # Hono API worker (port 8787)
│   ├── consumer/      # Variant consumer worker (port 8788)
│   ├── frontend/      # SvelteKit UI (port 5173)
│   ├── database/      # D1 database schema & migrations
│   └── shared/        # Shared types & utilities
├── wrangler.toml      # Production Cloudflare config
├── wrangler.dev.toml  # Local development config
└── .dev.vars          # Local secrets (git-ignored)
```

---

## Local Development Features

### Auto-Authentication

In development mode (`ENVIRONMENT=development`):
- ✅ Cloudflare Access authentication is **bypassed**
- ✅ All requests use a mock "dev-user" account
- ✅ No GitHub SSO needed locally
- ✅ All API endpoints work out of the box

### Local Resources

All Cloudflare resources run locally via Wrangler:

- **D1 Database** → SQLite file in `.wrangler/state/`
- **R2 Storage** → Local file system
- **KV Cache** → Local SQLite
- **Queues** → In-memory (messages between API and consumer)

### Environment Variables

Development mode sets:
```toml
ENVIRONMENT = "development"
CF_ACCESS_AUD = "dev"              # Bypasses auth checks
TURNSTILE_SECRET_KEY = "1x00..."   # Always passes
```

---

## Testing the Application

### Via Frontend (Easiest)

1. Open http://localhost:5173
2. Upload images (Dashboard → Upload)
3. Browse images, create albums, manage API keys
4. Everything "just works" with dev auth

### Via API Directly

```bash
# Health check
curl http://localhost:8787/health

# List images (dev mode - no auth needed)
curl http://localhost:8787/v1/images

# Create an album
curl -X POST http://localhost:8787/v1/albums \
  -H "Content-Type: application/json" \
  -d '{"album":"test","title":"Test Album"}'
```

See [API.md](./API.md) for complete endpoint documentation.

---

## Common Issues

### Port Already in Use

```bash
# Kill processes on ports
lsof -ti:8787 | xargs kill  # API
lsof -ti:5173 | xargs kill  # Frontend
lsof -ti:8788 | xargs kill  # Consumer
```

### Database Errors ("no such table")

Re-run migrations:

```bash
pnpm migrate:d1:local
```

Or delete and recreate:

```bash
rm -rf .wrangler/state/
pnpm setup:local
```

### "Resource not found" at localhost:8787

This is **normal**! The root path `/` doesn't serve anything.

Try these instead:
- `/health` - Health check endpoint
- `/v1/images` - API endpoint
- Or use the frontend at http://localhost:5173

### Changes Not Reflecting

```bash
# Restart dev servers
# Ctrl+C to stop, then:
pnpm dev:all
```

### Wrangler Version Warning

Update Wrangler if you see warnings:

```bash
pnpm add -D wrangler@latest
```

---

## Scripts Reference

| Command | Description |
|---------|-------------|
| `pnpm install` | Install all dependencies |
| `pnpm setup:local` | Automated local setup |
| `pnpm dev:all` | Start API + Frontend together |
| `pnpm dev` | Start API worker only |
| `pnpm dev:frontend` | Start frontend only |
| `pnpm dev:consumer` | Start consumer worker only |
| `pnpm migrate:d1:local` | Apply migrations locally |
| `pnpm build` | Build all packages |
| `pnpm type-check` | Run TypeScript checks |
| `pnpm lint` | Run linters |

---

## What's Next?

- 📖 Read [QUICKSTART.md](./QUICKSTART.md) for a faster overview
- 🔧 Check [API.md](./API.md) for API documentation
- 🚀 See [DEPLOY.md](./DEPLOY.md) for production deployment
- 🤝 Read [CONTRIBUTING.md](./CONTRIBUTING.md) to contribute

---

## Need Help?

- **Bug?** Open an issue on GitHub
- **Question?** Check the discussions section
- **Documentation issue?** Submit a PR to improve these docs!

Happy coding! 🎉
