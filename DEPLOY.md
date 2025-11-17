# PixelFlare CDN - Deployment Guide

One-click deployment of your own image CDN on Cloudflare.

**Related Documentation:**
- [GitHub Repository Setup](GITHUB_SETUP.md) - For automated CI/CD deployment
- [Terraform Setup Guide](terraform/SETUP_GUIDE.md) - Detailed infrastructure setup
- [Local Development](README.md) - Running locally

## Quick Start (5 minutes)

### 1. Prerequisites

- Cloudflare account with a domain added
- GitHub account (for OAuth login)
- [Terraform](https://terraform.io/downloads) installed
- [Node.js](https://nodejs.org) 18+ and pnpm
- [jq](https://stedolan.github.io/jq/) installed (for JSON processing)

### 2. Configure Environment

```bash
# Copy and edit the environment file
cp .env.example .env
```

Edit `.env` with your values:

```bash
# REQUIRED - Get from Cloudflare Dashboard
CLOUDFLARE_API_TOKEN=your_token
CLOUDFLARE_ACCOUNT_ID=your_account_id
DOMAIN=yourdomain.com

# OPTIONAL - GitHub OAuth (for authentication)
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
```

### 3. Run Pre-flight Check

```bash
./scripts/preflight-check.sh
```

This validates:
- All required tools are installed
- Environment is configured correctly
- Cloudflare API token is valid
- Domain exists in your Cloudflare account

### 4. Deploy Infrastructure

```bash
# Generate Terraform config from .env
./scripts/env-to-tfvars.sh

# Deploy
cd terraform
terraform init
terraform plan    # Review changes
terraform apply   # Type 'yes' to confirm
```

### 5. Configure GitHub OAuth Callback

After Terraform apply, note the `github_callback_url` output.
Update your GitHub OAuth App with this callback URL.

### 6. Deploy Worker Code

```bash
# Back to project root
cd ..

# Generate wrangler config from Terraform outputs
./scripts/generate-wrangler-config.sh

# Set the API hash secret
npx wrangler secret put API_HASH_SECRET
# (paste the value from terraform output api_hash_secret)

# Deploy the worker
npx wrangler deploy -c wrangler.production.toml

# Run database migrations
npx wrangler d1 migrations apply pixflare-production-db -c wrangler.production.toml
```

### 7. Verify Deployment

Your CDN is now live at:
- App: https://app.yourdomain.com
- API: https://api.yourdomain.com
- CDN: https://cdn.yourdomain.com

**Quick verification:**
```bash
# Check API health
curl https://api.yourdomain.com/health

# Check if Access auth is working (should redirect to login)
curl -I https://app.yourdomain.com
```

### 8. Post-Deployment Checklist

- [ ] Test GitHub OAuth login at app URL
- [ ] Upload a test image through the app
- [ ] Verify image is accessible via CDN URL
- [ ] Check Cloudflare dashboard for Workers analytics
- [ ] Set up monitoring/alerting (optional)

---

## Terraform Outputs Reference

After `terraform apply`, these outputs are available:

| Output | Description | Where to Use |
|--------|-------------|--------------|
| `api_url` | API endpoint | Frontend config |
| `app_url` | App URL | Bookmarks |
| `cdn_url` | CDN URL | Image URLs |
| `github_callback_url` | OAuth callback | GitHub OAuth App settings |
| `cf_access_aud` | Access audience tag | Worker env var |
| `cf_access_certs_url` | JWT verification URL | Worker env var |
| `d1_database_id` | Database ID | wrangler.toml |
| `d1_database_name` | Database name | Migrations |
| `kv_namespace_id` | KV namespace ID | wrangler.toml |
| `r2_bucket_name` | Storage bucket | wrangler.toml |
| `queue_name` | Queue name | wrangler.toml |
| `worker_script_name` | Worker name | wrangler.toml |
| `api_hash_secret` | API key secret | Wrangler secret |
| `wrangler_config` | All config as JSON | Auto-generation |

View any output:
```bash
cd terraform
terraform output api_url
terraform output -raw api_hash_secret
terraform output -json wrangler_config | jq
```

---

## Configuration Options

### Disable Features

Edit `.env` or `terraform.tfvars`:

```bash
# Disable Cloudflare Access (no auth, open access)
ENABLE_ACCESS=false

# Disable Queues (no variant generation, Free plan compatible)
ENABLE_QUEUES=false

# Disable custom domains (use workers.dev subdomain)
ENABLE_CUSTOM_DOMAIN=false
```

### Without Queues (Free Plan)

If you're on the Workers Free plan:

```bash
ENABLE_QUEUES=false
```

**Impact**: Image variants (thumbnails, resized images) won't be auto-generated.
Users receive original images for all size requests.

### Without Authentication

For public/self-hosted instances:

```bash
ENABLE_ACCESS=false
```

**Impact**: No login required. Set `DEFAULT_OWNER` in wrangler.toml for single-user mode.

---

## Updating Your Deployment

### Update Infrastructure

```bash
cd terraform
terraform plan    # See what will change
terraform apply   # Apply changes
./scripts/generate-wrangler-config.sh  # Regenerate wrangler config
```

### Update Worker Code

```bash
npx wrangler deploy -c wrangler.production.toml
```

### Run New Migrations

```bash
npx wrangler d1 migrations apply pixflare-production-db -c wrangler.production.toml
```

---

## Destroying Infrastructure

```bash
cd terraform
terraform destroy
```

**Warning**: This will delete ALL resources including:
- R2 bucket and all images
- D1 database and all data
- KV namespace and cache
- Worker script
- DNS records
- Access applications

---

## Troubleshooting

### "Queue not found" error
You're on the Workers Free plan. Set `ENABLE_QUEUES=false`.

### "Zone not found" error
Your domain isn't added to Cloudflare yet, or the API token lacks DNS permissions.

### GitHub OAuth not working
1. Check callback URL matches `github_callback_url` output exactly
2. Ensure GitHub OAuth App is not in "Request user authorization (OAuth)"—use "Web application"

### Worker not accessible
1. Check DNS propagation: `dig api.yourdomain.com`
2. Verify routes: `terraform output worker_custom_domains`
3. Check Cloudflare dashboard for Workers > your-worker > Routes

---

## Security Best Practices

1. **Never commit secrets**: `.env`, `terraform.tfvars`, `*.auto.tfvars` are gitignored
2. **Rotate API tokens**: Create tokens with minimal required permissions
3. **Use strong secrets**: Let Terraform auto-generate `api_hash_secret`
4. **Enable Access**: Use Cloudflare Access for authentication in production
5. **Monitor usage**: Check Cloudflare Analytics for suspicious activity
