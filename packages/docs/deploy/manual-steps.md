---
title: "Manual Cloudflare Configuration"
---

# Manual Cloudflare Configuration

There's a few things which Terraform can't yet automate for us, and so needs to be configured via your Cloudflare dashboard.


## Before Terraform

### 1. Create Cloudflare API Token

1. Go to https://dash.cloudflare.com/profile/api-tokens
2. Click "Create Token", then "Custom token"
3. Add these permissions:
   - Account > Workers Scripts > Edit
   - Account > Workers KV Storage > Edit
   - Account > Workers R2 Storage > Edit
   - Account > D1 > Edit
   - Account > Access: Apps and Policies > Edit
   - Account > Cloudflare Queues > Edit
   - Zone > DNS > Edit
   - Zone > Workers Routes > Edit
   - Zone > WAF > Edit
4. Restrict to your zone
5. Create and copy the token

### 2. Create GitHub OAuth App

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Fill in:
   - Application name: Your app name
   - Homepage URL: https://app.yourdomain.com
   - Authorization callback URL: leave blank for now
4. Register and copy the Client ID
5. Generate a client secret and copy it (you only see it once)

### 3. Find Your Cloudflare Account ID

1. Go to https://dash.cloudflare.com
2. Select your domain
3. Copy the Account ID from the right sidebar or URL

### 4. Find Your Access Team Domain

1. Go to https://one.dash.cloudflare.com
2. Look at your Access application URLs
3. Your team domain is the subdomain before .cloudflareaccess.com
   - Example: "myteam" from myteam.cloudflareaccess.com


## After Terraform Apply

### 5. Update GitHub OAuth Callback URL

Run this to get the callback URL:

```
terraform output github_callback_url
```

Then go back to your GitHub OAuth App settings and paste this URL into "Authorization callback URL".

### 6. Configure R2 Custom Domain

Terraform cannot create R2 custom domains yet.

1. Go to Cloudflare Dashboard > R2
2. Click your bucket (e.g. pixflare-production-images)
3. Go to Settings > Custom Domains
4. Click "Connect Domain"
5. Enter your R2 subdomain (e.g. r2.yourdomain.com)
6. Click Connect Domain

This is required for image resizing to work. Use a different subdomain from your CDN.

### 7. Enable Image Resizing

Requires Pro plan ($20/month).

1. Go to Cloudflare Dashboard > your zone
2. Go to Speed > Optimization
3. Find "Image Resizing" and toggle it ON

Without this, images will not be resized.

### 8. Run Database Migrations

```
terraform output d1_database_name
npx wrangler d1 migrations apply YOUR_DATABASE_NAME --remote
```

### 9. Set Worker Secrets

```
terraform output -raw api_hash_secret | npx wrangler secret put API_HASH_SECRET
terraform output -raw upload_token_secret | npx wrangler secret put UPLOAD_TOKEN_SECRET
```

### 10. Generate Wrangler Config and Deploy Worker

```
./scripts/generate-wrangler-config.sh prod
pnpm deploy:worker
```

### 11. Deploy Frontend to Cloudflare Pages

Option A - Connect via Git:

1. Go to Cloudflare Dashboard > Workers & Pages
2. Click Create application > Pages > Connect to Git
3. Select your repository
4. Build settings:
   - Build command: pnpm install && pnpm build
   - Build output: packages/frontend/.svelte-kit/cloudflare
   - Root directory: /
5. Add env var: VITE_API_URL = https://api.yourdomain.com
6. Deploy

Option B - Manual deploy:

```
cd packages/frontend
VITE_API_URL=https://api.yourdomain.com pnpm build
npx wrangler pages deploy .svelte-kit/cloudflare --project-name=your-project
```


## Verification

1. Visit https://app.yourdomain.com - should show login
2. Log in with GitHub
3. Upload an image
4. Visit https://cdn.yourdomain.com/yourname/album/image.jpg/w128 - should be resized
5. Visit https://r2.yourdomain.com/yourname/album/image.jpg - should return 403


## Optional

### Create Turnstile Widget (Bot Protection)

If you want bot protection on uploads:

1. Go to https://dash.cloudflare.com/turnstile
2. Click "Add site"
3. Enter your domain and choose widget mode (managed is fine)
4. Copy the Site Key and Secret Key
5. Add to terraform.tfvars:
   ```
   turnstile_site_key   = "your-site-key"
   turnstile_secret_key = "your-secret-key"
   ```
6. Run terraform apply and redeploy

### Enable Tiered Cache

For high traffic, this reduces origin hits:

1. Go to Cloudflare Dashboard > your zone
2. Go to Caching > Tiered Cache
3. Enable "Smart Tiered Cache Topology"
