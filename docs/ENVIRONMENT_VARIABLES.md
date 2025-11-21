# Environment Variables Reference

This document describes all environment variables used across PixelFlare CDN.

## Configuration Flow

```
Local Development:
  .env → terraform.tfvars → terraform → wrangler config → Worker runtime

CI/CD:
  GitHub Secrets → terraform.tfvars → terraform → wrangler config → Worker runtime
```

---

## Terraform Variables (`.env` / `terraform.tfvars`)

### Required

| Variable | Description | Example | Where Used |
|----------|-------------|---------|------------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API access token | `abc123...` | Terraform provider |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID | `dddd53d1ca3de19f...` | All resource creation |
| `DOMAIN` | Your root domain | `pixelflare.cc` | DNS, Access, Workers |
| `PROJECT_NAME` | Project name prefix | `pixflare` | Resource naming |
| `ENVIRONMENT` | Deployment environment | `production` | Resource naming |

### GitHub OAuth (Required if using Cloudflare Access)

| Variable | Description | How to Get |
|----------|-------------|------------|
| `GITHUB_OAUTH_CLIENT_ID` | GitHub OAuth app client ID | Create at github.com/settings/developers |
| `GITHUB_OAUTH_CLIENT_SECRET` | GitHub OAuth app secret | From OAuth app settings |

### Optional - Access Control

| Variable | Description | Default |
|----------|-------------|---------|
| `ALLOWED_EMAILS` | Comma-separated list of allowed emails | `""` (allow all) |
| `ALLOWED_EMAIL_DOMAINS` | Comma-separated list of allowed domains | `""` (allow all) |
| `ACCESS_TEAM_DOMAIN` | Cloudflare Access team domain | `your-team` |
| `SESSION_DURATION` | Access session duration | `24h` |

### Optional - Infrastructure

| Variable | Description | Default |
|----------|-------------|---------|
| `ENABLE_GATEWAY` | Enable single-domain gateway worker | `true` |
| `ENABLE_ACCESS` | Enable Cloudflare Access authentication | `true` |
| `ENABLE_CUSTOM_DOMAIN` | Configure custom domains for workers | `true` |
| `ENABLE_QUEUES` | Enable variant generation queue | `true` |
| `ENABLE_R2_PROTECTION` | Enable WAF protection for R2 bucket | `true` |
| `ENABLE_SUBDOMAIN_REDIRECTS` | Redirect old subdomains to new paths | `true` |

### Optional - Subdomains

| Variable | Description | Default |
|----------|-------------|---------|
| `SUBDOMAIN_APP` | App subdomain | `app` |
| `SUBDOMAIN_API` | API subdomain | `api` |
| `SUBDOMAIN_CDN` | CDN subdomain | `cdn` |
| `R2_SUBDOMAIN` | R2 custom domain subdomain | `r2` |

### Optional - Resource Names

| Variable | Description | Default |
|----------|-------------|---------|
| `R2_BUCKET_NAME` | Override R2 bucket name | `{project}-{env}-images` |
| `D1_DATABASE_NAME` | Override D1 database name | `{project}-{env}-db` |
| `KV_NAMESPACE_NAME` | Override KV namespace name | `{project}-{env}-cache` |

---

## Worker Environment Variables (Wrangler Config)

These are set automatically by terraform outputs via `generate-wrangler-config.sh`.

### Required in Production

| Variable | Description | Source |
|----------|-------------|--------|
| `CDN_PUBLIC_HOST` | Public hostname for CDN URLs | Terraform output |
| `API_HOST` | API hostname (includes `/api` in gateway mode) | Terraform output |
| `APP_HOST` | Frontend hostname | Terraform output |
| `ENVIRONMENT` | Current environment | Terraform variable |

### Authentication (Set by Terraform)

| Variable | Description | When Set |
|----------|-------------|----------|
| `CF_ACCESS_AUD` | Cloudflare Access audience tag | If `ENABLE_ACCESS=true` |
| `CF_ACCESS_CERTS_URL` | Access public key URL | If `ENABLE_ACCESS=true` |

### Secrets (Set via `wrangler secret put`)

| Variable | Description | Generate With |
|----------|-------------|---------------|
| `API_HASH_SECRET` | Secret for hashing API keys | `openssl rand -hex 32` |
| `UPLOAD_TOKEN_SECRET` | Secret for signing upload URLs | `openssl rand -hex 32` |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret | From Turnstile dashboard |

### Optional

| Variable | Description | Default |
|----------|-------------|---------|
| `TURNSTILE_SITE_KEY` | Turnstile site key | From Terraform |
| `R2_CUSTOM_DOMAIN` | R2 custom domain for image resizing | From Terraform |
| `DEFAULT_VARIANT` | Default image variant | `w1024` |
| `ALLOWED_VARIANTS` | JSON array of allowed variants | `["w128","w256",...]` |

### Development Only

| Variable | Description | Default |
|----------|-------------|---------|
| `DEFAULT_OWNER` | Default user in no-auth mode | `dev-user` |
| `MOCK_AUTH_ENABLED` | Enable mock authentication | `false` |

**⚠️ Dev Secrets** (in `wrangler.dev.toml`, NEVER use in production):
- `API_HASH_SECRET = "dev-hash-secret-do-not-use-in-production"`
- `UPLOAD_TOKEN_SECRET = "dev-upload-token-secret-do-not-use-in-production"`

---

## Frontend Environment Variables (Vite)

Set in `packages/frontend/.env` or `packages/frontend/.env.local`.

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | API base URL | `http://localhost:8787` (dev)<br>`/api` (prod) |
| `VITE_MOCK_AUTH` | Mock user for local dev | `""` (disabled) |

**Format for `VITE_MOCK_AUTH`:**
```bash
# Username only
VITE_MOCK_AUTH=alice

# Username with email
VITE_MOCK_AUTH=alice:alice@example.com
```

---

## Secret Rotation Procedures

### Rotating `API_HASH_SECRET`

**⚠️ WARNING**: This will invalidate ALL existing API keys.

```bash
# 1. Generate new secret
NEW_SECRET=$(openssl rand -hex 32)

# 2. Update in Workers (production)
echo $NEW_SECRET | wrangler secret put API_HASH_SECRET --config packages/api/wrangler.production.toml

# 3. Notify users to regenerate API keys
# 4. Old keys will stop working immediately
```

### Rotating `UPLOAD_TOKEN_SECRET`

**⚠️ WARNING**: This will invalidate in-flight upload URLs (typically short-lived).

```bash
# 1. Generate new secret
NEW_SECRET=$(openssl rand -hex 32)

# 2. Update in Workers
echo $NEW_SECRET | wrangler secret put UPLOAD_TOKEN_SECRET --config packages/api/wrangler.production.toml

# 3. Upload URLs generated before rotation will fail
# 4. New uploads will work immediately
```

### Rotating `CLOUDFLARE_API_TOKEN`

```bash
# 1. Create new token in Cloudflare dashboard with same permissions
# 2. Update in GitHub Secrets (for CI/CD)
# 3. Update in local .env file
# 4. Run terraform apply to verify new token works
# 5. Revoke old token in Cloudflare dashboard
```

---

## Validation

### Check Required Secrets Are Set

```bash
# In Worker
wrangler secret list --config packages/api/wrangler.production.toml

# Should show:
# - API_HASH_SECRET
# - UPLOAD_TOKEN_SECRET
# - TURNSTILE_SECRET_KEY (if using Turnstile)
```

### Verify Configuration

```bash
# Test terraform variables
cd terraform && terraform validate

# Test wrangler config
wrangler deploy --config packages/api/wrangler.production.toml --dry-run

# Test frontend build
cd packages/frontend && pnpm build
```

---

## Common Issues

### `VITE_API_URL` not working in production

**Symptom**: Frontend can't connect to API in production.

**Solution**: In production, don't set `VITE_API_URL`. It defaults to `/api` which routes through the gateway worker.

### Upload tokens failing

**Symptom**: Image upload returns "Invalid or expired upload token"

**Possible causes**:
1. `UPLOAD_TOKEN_SECRET` not set in Worker
2. `UPLOAD_TOKEN_SECRET` rotated recently
3. Upload URL expired (default: 1 hour)

**Solution**:
```bash
# Verify secret is set
wrangler secret list --config packages/api/wrangler.production.toml | grep UPLOAD_TOKEN_SECRET

# If missing, set it
openssl rand -hex 32 | wrangler secret put UPLOAD_TOKEN_SECRET --config packages/api/wrangler.production.toml
```

### Access authentication not working

**Symptom**: Users can't log in or keep getting redirected.

**Possible causes**:
1. `CF_ACCESS_AUD` doesn't match Cloudflare Access app
2. GitHub OAuth callback URL not configured
3. Access policy doesn't allow user's email

**Solution**:
```bash
# 1. Check Access configuration
cd terraform && terraform output cf_access_aud

# 2. Verify in wrangler config
grep CF_ACCESS_AUD packages/api/wrangler.production.toml

# 3. Check callback URL
terraform output github_callback_url
# Must match GitHub OAuth app settings
```

---

## Security Best Practices

1. **Never commit secrets** - Use `.env.local` for local secrets
2. **Rotate secrets regularly** - Especially after team member departures
3. **Use least-privilege tokens** - Cloudflare API tokens should have minimal permissions
4. **Separate environments** - Use different tokens/secrets for dev/staging/prod
5. **Monitor secret usage** - Enable Cloudflare audit logs
6. **Use GitHub Environments** - Protect production with approval gates

---

## See Also

- [Deployment Guide](packages/docs/deploy/terraform.md)
- [Manual Setup Steps](packages/docs/deploy/manual-steps.md)
- [Security Best Practices](SECURITY.md) *(TODO)*
