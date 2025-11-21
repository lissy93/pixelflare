---
title: "GitHub Repository Setup for PixelFlare CDN"
---

# GitHub Repository Setup for PixelFlare CDN

Complete guide to configure your forked repository for automated deployment.

## Quick Setup Checklist

- [ ] Fork the repository
- [ ] Configure GitHub Secrets (required)
- [ ] Configure GitHub Variables (required)
- [ ] Set up GitHub Environments (recommended)
- [ ] Run Infrastructure workflow
- [ ] Update GitHub OAuth callback URL
- [ ] Run Deploy workflow

---

## 1. Fork the Repository

1. Click "Fork" on the main repo
2. Keep all branches (or just `main`)
3. Clone your fork locally if needed

---

## 2. GitHub Secrets (Settings → Secrets and variables → Actions)

### Required Secrets

| Secret Name | Description | How to Get |
|-------------|-------------|------------|
| `CLOUDFLARE_API_TOKEN` | API token with full permissions | [Create in Cloudflare Dashboard](#creating-cloudflare-api-token) |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID | Dashboard URL or Account Settings |

### Optional Secrets (for features)

| Secret Name | Description | When Needed |
|-------------|-------------|-------------|
| `GITHUB_OAUTH_CLIENT_ID` | GitHub OAuth App client ID | Authentication via GitHub login |
| `GITHUB_OAUTH_CLIENT_SECRET` | GitHub OAuth App client secret | Authentication via GitHub login |
| `TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key | Bot protection |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret key | Bot protection |
| `VITE_API_URL` | Production API URL (auto-derived if not set) | Frontend builds |

---

## 3. GitHub Variables (Settings → Secrets and variables → Actions → Variables)

### Required Variables

| Variable Name | Description | Example |
|---------------|-------------|---------|
| `DOMAIN` | Your domain (must be in Cloudflare) | `example.com` |

### Optional Variables (have defaults)

| Variable Name | Default | Description |
|---------------|---------|-------------|
| `PROJECT_NAME` | `pixflare` | Prefix for all resources |
| `SUBDOMAIN_APP` | `app` | App subdomain (app.domain.com) |
| `SUBDOMAIN_API` | `api` | API subdomain (api.domain.com) |
| `SUBDOMAIN_CDN` | `cdn` | CDN subdomain (cdn.domain.com) |
| `ENABLE_ACCESS` | `true` | Enable Cloudflare Access auth |
| `ENABLE_QUEUES` | `true` | Enable Queues (requires paid plan) |
| `ENABLE_CUSTOM_DOMAIN` | `true` | Use custom domains |

---

## 4. Creating Cloudflare API Token

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → My Profile → API Tokens
2. Click "Create Token"
3. Use "Custom Token" template
4. Configure permissions:

```
Account:
  - Cloudflare Pages: Edit
  - Workers R2 Storage: Edit
  - Workers Scripts: Edit
  - Workers KV Storage: Edit
  - D1: Edit
  - Access: Apps and Policies: Edit
  - Workers Queues: Edit (if using queues)

Zone (your domain):
  - DNS: Edit
  - Workers Routes: Edit
```

5. Set "Account Resources" to your account
6. Set "Zone Resources" to your domain
7. Create and copy the token

---

## 5. Creating GitHub OAuth App (Optional)

Only needed if `ENABLE_ACCESS=true` and you want GitHub login.

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in:
   - **Application name**: `PixelFlare CDN` (or your project name)
   - **Homepage URL**: `https://app.yourdomain.com`
   - **Authorization callback URL**: Leave blank for now (update after first terraform apply)
4. Click "Register application"
5. Copy Client ID → `GITHUB_OAUTH_CLIENT_ID` secret
6. Generate client secret → `GITHUB_OAUTH_CLIENT_SECRET` secret

**Important**: After running the Infrastructure workflow, update the callback URL with the value from the workflow output.

---

## 6. GitHub Environments (Recommended for Production)

For production deployments, set up approval gates:

1. Go to Settings → Environments
2. Create environment: `production`
3. Configure:
   - **Required reviewers**: Add yourself or team members
   - **Wait timer**: 0-30 minutes (optional delay)
   - **Deployment branches**: Limit to `main` only

Repeat for `staging` and `dev` if needed.

---

## 7. Deployment Workflows

### Infrastructure Workflow (terraform)

**What it does**: Creates all Cloudflare resources (R2, D1, KV, Workers, Access, DNS)

**Run manually**: Actions → "Deploy Infrastructure" → Run workflow

**Inputs**:
- Environment: `production`, `staging`, or `dev`
- Action: `plan` (preview), `apply` (create), or `destroy` (delete)

**Outputs** (in workflow summary):
- All resource IDs and names
- GitHub OAuth callback URL (update your OAuth App!)
- Wrangler config (downloadable artifact)

### Deploy Workflow (code)

**What it does**: Deploys Worker code, runs migrations, deploys frontend

**Triggers**:
- Automatically on push to `main`
- Manually via Actions tab

**Prerequisites**: Infrastructure must be deployed first!

---

## 8. First-Time Deployment

1. **Set up secrets and variables** (steps 2-3 above)

2. **Run Infrastructure workflow**:
   ```
   Actions → "Deploy Infrastructure" → Run workflow
   - Environment: production
   - Action: apply
   ```

3. **Get callback URL** from workflow summary output

4. **Update GitHub OAuth App** with the callback URL

5. **Run Deploy workflow**:
   ```
   Actions → "Deploy PixelFlare CDN" → Run workflow
   ```

6. **Verify deployment** at your URLs

---

## 9. Keeping Your Fork Updated

To get updates from the main repository:

```bash
# Add upstream remote (once)
git remote add upstream https://github.com/original/pixflare.git

# Fetch and merge updates
git fetch upstream
git merge upstream/main

# Push to your fork
git push origin main
```

**Warning**: Review changes before merging—infrastructure changes may require re-running Terraform.

---

## 10. Troubleshooting

### Workflow fails with "secret not found"
- Check secret name matches exactly (case-sensitive)
- Ensure secrets are in "Repository secrets", not "Environment secrets" (unless using environments)

### "Zone not found" error
- Domain must be added to Cloudflare account
- API token must have zone access for that domain

### OAuth callback not working
- Callback URL must match exactly (including https://)
- GitHub OAuth App must be "Web application" type

### Infrastructure workflow skips apply
- Check that `action` input is set to `apply`, not `plan`

### D1 migrations fail
- Infrastructure must be deployed first
- Database must exist in Cloudflare

---

## 11. Security Best Practices

1. **Never expose secrets in logs** - GitHub automatically masks them
2. **Use environments for production** - Require approval before deploying
3. **Rotate API tokens periodically** - Create new token, update secret, revoke old token
4. **Limit branch access** - Only allow `main` branch to deploy to production
5. **Review workflow changes** - PRs modifying `.github/workflows/` should be carefully reviewed

---

## 12. Cost Considerations

| Resource | Free Tier | Paid Plan |
|----------|-----------|-----------|
| Workers | 100k req/day | $5/mo + usage |
| R2 | 10GB storage | $0.015/GB/mo |
| D1 | 5GB storage | $0.75/GB/mo |
| KV | 1GB storage | $0.50/GB/mo |
| Queues | ❌ Not available | $0.40/M operations |
| Pages | Unlimited | Unlimited |

**Recommendation**: Start with `ENABLE_QUEUES=false` for free tier, upgrade when needed.
