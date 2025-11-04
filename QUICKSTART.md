# 🚀 Quick Start Guide

Get PixelFlare running locally in 4 steps:

## Step 1: Install Dependencies

```bash
pnpm install
```

This installs all packages including the correct Svelte 5 compatible versions.

## Step 2: Set Up Local Development

```bash
pnpm setup:local
```

This will:
- Create `.dev.vars` with development secrets
- Apply database migrations
- Set up local storage

## Step 3: Start Development Servers

```bash
pnpm dev:all
```

This starts both the API and frontend servers together.

**Alternative (Manual):** Start them separately in different terminals:
```bash
# Terminal 1 - API
pnpm dev

# Terminal 2 - Frontend
pnpm dev:frontend
```

## Open Your Browser

Visit: **http://localhost:5173**

You should see the PixelFlare homepage!

## Using the Application

**Development Mode Features:**
- Auto-authenticated as "dev-user" (no login required)
- Upload images at http://localhost:5173/app/upload
- View images at http://localhost:5173/app/images
- All API endpoints work without real Cloudflare Access

## API Testing

**Health Check:**
```bash
curl http://localhost:8787/health
```

**List Images:**
```bash
curl http://localhost:8787/v1/images
```

**Upload Image:**
See API.md for complete API documentation.

## File Structure

```
Your development setup:
- Frontend:  http://localhost:5173  (SvelteKit)
- API:       http://localhost:8787  (Hono Worker)
- Database:  Local D1 (SQLite)
- Storage:   Local R2 simulation
```

## Troubleshooting

**Port already in use?**
```bash
# Kill processes on ports
lsof -ti:8787 | xargs kill
lsof -ti:5173 | xargs kill
```

**Database errors?**
```bash
# Re-run migrations
pnpm migrate:d1:local
```

**Need help?**
Check LOCAL_DEV.md for detailed information.

## What's Next?

- Upload some test images
- Explore the dashboard
- Try the API endpoints
- Read the full documentation

**Happy coding! 🎉**
