# PixelFlare CDN

> Deploy your own Imgur alternative on Cloudflare!

A self-hostable, Cloudflare-native image CDN with library management, built with modern web technologies.

## Features

- **Quick, easy and free to deploy** - One-click fork-and-deploy via GitHub Actions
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
│   ├── frontend/      # SvelteKit UI (Cloudflare Pages)
│   ├── docs/          # VitePress documentation
│   ├── shared/        # Shared types and constants
│   ├── config/        # Shared configuration
│   └── database/      # D1 schema and migrations
├── terraform/         # Infrastructure as Code
└── wrangler.toml      # Workers configuration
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
