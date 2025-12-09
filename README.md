# Pixelflare CDN

> Deploy your own Imgur alternative on Cloudflare!

A self-hostable, Cloudflare-native image CDN with library management, built with modern web technologies.

## Features

- **Deploy your own** - Fork and deploy to your Cloudflare account (~30 min setup)
- **Web UI and API access** - Intuitive dashboard and RESTful API for programmatic use
- **Organization** - Organize images into albums and tag them for easy discovery
- **Built-in transformations** - On-the-fly resizing, cropping, and format conversion
- **Permanent URLs** - Images never expire (unless you manually delete them!)
- **Highly performant** - Served on edge via Cloudflare's global network
- **Cost effective** - Generous free tier, pay only for what you use
- **Multi-user support** - GitHub SSO with Cloudflare Access

## Tech Stack

This is a **vendor-locked Cloudflare** application:

- **Frontend** - SvelteKit on Cloudflare Pages
- **API** - Cloudflare Workers with Hono framework
- **Storage** - Cloudflare R2 object storage
- **Database** - Cloudflare D1 (SQLite) with Drizzle ORM
- **Cache** - Cloudflare KV for edge caching
- **Auth** - Cloudflare Access with GitHub IdP
- **Images** - Cloudflare Image Resizing for transformations

## Quick Start

```bash
# Clone and install
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install

# Set up local environment
pnpm setup:local

# Start development servers
pnpm dev
```

Open http://localhost:5173

## Deploying to Production

### Prerequisites
- Cloudflare account with a domain added
- GitHub account (for OAuth and CI/CD)
- ~30 minutes for first-time setup

### Quick Deploy
1. **Fork this repository**
2. **Configure secrets** - See [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md)
3. **Deploy infrastructure** - Run terraform or use GitHub Actions
4. **Complete manual steps** - See [packages/docs/deploy/manual-steps.md](packages/docs/deploy/manual-steps.md)
5. **Deploy application** - `pnpm deploy` or use GitHub Actions

### Detailed Guides
- [Terraform Deployment](packages/docs/deploy/terraform.md) - Recommended automated setup
- [Manual Setup](packages/docs/deploy/manual-steps.md) - Step-by-step manual configuration
- [GitHub Actions Setup](packages/docs/deploy/github-setup.md) - CI/CD configuration

## Documentation

Full documentation is available in the `packages/docs` directory.

```bash
# Run docs locally
pnpm docs:dev
```

**Key sections:**
- [Getting Started](packages/docs/guide/getting-started.md)
- [API Reference](packages/docs/api/index.md)
- [Terraform Setup](packages/docs/deploy/terraform.md)
- [Manual Setup Steps](packages/docs/deploy/manual-steps.md)

## Project Structure

```
pixflare/
├── packages/
│   ├── api/           # API Worker (Hono + TypeScript)
│   │   ├── wrangler.dev.toml         # Local development config
│   │   └── wrangler.production.toml  # Production config (auto-generated)
│   ├── frontend/      # SvelteKit UI (Cloudflare Pages)
│   │   └── wrangler.toml             # Pages deployment config
│   ├── gateway/       # Gateway Worker (single-domain routing)
│   │   └── wrangler.toml             # Gateway deployment config
│   ├── docs/          # VitePress documentation
│   │   └── wrangler.toml             # Docs Pages config
│   ├── shared/        # Shared types and constants
│   ├── config/        # Shared configuration
│   └── database/      # D1 schema and migrations
├── terraform/         # Infrastructure as Code
└── scripts/           # Build and deployment scripts
```

## CDN URLs

```
https://cdn.example.com/{owner}/{album}/{filename}
https://cdn.example.com/{owner}/{album}/{filename}/{variant}
```

Variants: `w128`, `w256`, `w512`, `w1024`, `w1536`, `w2048`, `thumb`, `og-image`

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start API and frontend dev servers |
| `pnpm build` | Build all packages |
| `pnpm test` | Run all tests |
| `pnpm docs:dev` | Start docs dev server |
| `pnpm deploy:prod` | Deploy to production |

## License

MIT License - see [LICENSE](./LICENSE) for details.

## Support

- [Documentation](packages/docs/)
- [GitHub Issues](https://github.com/lissy93/pixflare/issues)
- [GitHub Discussions](https://github.com/lissy93/pixelflare/discussions)
