# Installation Guide

This guide walks you through deploying PixelFlare CDN on Cloudflare.

## Prerequisites

- Cloudflare account (free tier works)
- GitHub account
- Node.js 20+ and pnpm installed locally
- Domain name (optional, can use workers.dev subdomain)

## Quick Start (5 minutes)

### 1. Fork the Repository

Fork this repository to your GitHub account.

### 2. Create Cloudflare Resources

Create these resources in your Cloudflare dashboard:

**R2 Bucket:**
```bash
wrangler r2 bucket create pixflare-images
```

**D1 Database:**
```bash
wrangler d1 create pixflare-db
# Save the database ID from the output
```

**KV Namespace:**
```bash
wrangler kv:namespace create KV_CACHE
# Save the namespace ID from the output
```

**Queue:**
```bash
wrangler queues create pixflare-variant-queue
```

### 3. Configure Cloudflare Access

1. Go to Zero Trust Dashboard → Access → Applications
2. Create a new application for `/app/*`
3. Add GitHub as an identity provider
4. Save the Application AUD value

### 4. Configure Turnstile

1. Go to Turnstile → Add Site
2. Add your domain
3. Save the site key and secret key

### 5. Configure GitHub Secrets

In your forked repository, go to Settings → Secrets and add:

```
CF_API_TOKEN=<your_cloudflare_api_token>
CF_ACCOUNT_ID=<your_cloudflare_account_id>
VITE_API_URL=https://api.yourdomain.com
API_URL=https://api.yourdomain.com
APP_URL=https://app.yourdomain.com
```

### 6. Update wrangler.toml

Edit `wrangler.toml` and replace:
- `REPLACE_WITH_D1_DATABASE_ID` with your D1 database ID
- `REPLACE_WITH_KV_NAMESPACE_ID` with your KV namespace ID
- `REPLACE_WITH_ACCESS_AUD` with your Access application AUD
- `REPLACE_WITH_SITE_KEY` with your Turnstile site key
- Update domain names to match yours

### 7. Set Wrangler Secrets

```bash
echo "your_turnstile_secret_key" | wrangler secret put TURNSTILE_SECRET_KEY
echo "random_secret_string" | wrangler secret put API_HASH_SECRET
```

### 8. Deploy

Push to main branch or manually trigger the GitHub Actions workflow.

The deployment will:
1. Run tests
2. Apply database migrations
3. Deploy Workers (API + Consumer)
4. Deploy Frontend to Pages
5. Run smoke tests

## Local Development

### Install Dependencies

```bash
pnpm install
```

### Run Locally

```bash
# Terminal 1: API Worker
pnpm dev

# Terminal 2: Consumer Worker
pnpm dev:consumer

# Terminal 3: Frontend
pnpm dev:frontend
```

### Apply Migrations Locally

```bash
pnpm migrate:d1:local
```

## Troubleshooting

**Database not found:**
- Ensure you've applied migrations: `pnpm migrate:d1`
- Check D1 database ID in wrangler.toml

**Auth not working:**
- Verify Access application AUD is correct
- Check that your domain is protected by Cloudflare Access

**Images not uploading:**
- Verify R2 bucket name matches wrangler.toml
- Check API_HASH_SECRET is set

## Next Steps

- Configure your domain DNS records
- Set up custom branding
- Invite team members via Cloudflare Access
- Configure rate limits in Cloudflare dashboard

## Support

- Documentation: [docs/](./docs)
- Issues: [GitHub Issues](https://github.com/yourusername/pixflare/issues)
- Discussions: [GitHub Discussions](https://github.com/yourusername/pixflare/discussions)
