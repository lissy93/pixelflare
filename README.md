# PixelFlare CDN

> Deploy your own Imgur alternative on Cloudflare!

A self-hostable, Cloudflare-native image CDN with library management, built with modern web technologies.

## Features

- **Quick, easy and free to deploy** - One-click fork-and-deploy via GitHub Actions
- **Web UI and API access** - Intuitive dashboard and RESTful API for programmatic use
- **Organization** - Organize images into albums and tag them for easy discovery
- **Built-in transformations** - On-the-fly resizing, cropping, and format conversion
- **Permanent URLs** - Images never expire (unless you manually delete them!)
- **Easy export** - Bulk export images to any other storage provider
- **Highly performant** - Served on edge via Cloudflare's global network
- **Cost effective** - Generous free tier, pay only for what you use
- **Multi-user support** - GitHub SSO with Cloudflare Access
- **Internationalized** - i18n-ready with multi-language support
- **Accessible** - WCAG AA compliant
- **Modern UX** - Dark/light themes, mobile-first responsive design

## Tech Stack

This is a **vendor-locked Cloudflare** application, designed to leverage their excellent free tier and edge performance:

- **Frontend** - SvelteKit on Cloudflare Pages
- **API** - Cloudflare Workers with Hono framework
- **Storage** - Cloudflare R2 object storage
- **Database** - Cloudflare D1 (SQLite) with Drizzle ORM
- **Cache** - Cloudflare KV for edge caching and rate limiting
- **Queues** - Cloudflare Queues for async variant processing
- **Auth** - Cloudflare Access (Zero Trust) with GitHub IdP
- **Protection** - Cloudflare Turnstile and WAF
- **Images** - Cloudflare Workers image API for transformations
- **CDN** - Cloudflare CDN for global content delivery

## Project Structure

```
pixflare/
├─ wrangler.toml              # Cloudflare Workers configuration
├─ packages/
│  ├─ api/                    # API Worker (Hono + TypeScript)
│  ├─ consumer/               # Queue consumer for variant processing
│  ├─ frontend/               # SvelteKit UI (Cloudflare Pages)
│  ├─ shared/                 # Shared types and constants
│  └─ migrations/             # D1 database migrations (Drizzle)
├─ infra/terraform/           # Optional IaC for DNS, Access, Turnstile
├─ .github/workflows/         # CI/CD deployment workflows
└─ README.md                  # You're here!
```

## Getting Started

See [INSTALL.md](./INSTALL.md) for detailed setup instructions.

Quick start:

1. Fork this repository
2. Configure secrets in GitHub (see INSTALL.md)
3. Run the deployment workflow
4. Access your CDN!

## Development

This is a pnpm workspace monorepo.

```bash
# Install dependencies
pnpm install

# Run API worker locally
pnpm dev

# Run frontend locally
pnpm dev:frontend

# Run variant consumer locally
pnpm dev:consumer

# Run all tests
pnpm test

# Build all packages
pnpm build

# Deploy to Cloudflare
pnpm deploy:all
```

## API

See [API.md](./API.md) for complete REST API documentation.

Public CDN URLs follow this pattern:

```
https://cdn.example.com/{owner}/{album}/{filename}
https://cdn.example.com/{owner}/{album}/{filename}/{variant}
https://cdn.example.com/{shortId}
```

Example variants: `w128`, `w512`, `w1024`, `thumb`, `og-image`

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

MIT License - see [LICENSE](./LICENSE) for details.

## Support

- Documentation: [/docs](./docs)
- Issues: [GitHub Issues](https://github.com/yourusername/pixflare/issues)
- Discussions: [GitHub Discussions](https://github.com/yourusername/pixflare/discussions)

---

Built with by the open source community.
