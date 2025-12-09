# Pixelflare Complete Setup Guide

This guide walks through the complete setup process, combining Terraform automation with manual steps.

## Prerequisites

- [ ] Cloudflare account (Workers Paid plan)
- [ ] Domain added to Cloudflare
- [ ] Terraform >= 1.5.0 installed
- [ ] Node.js >= 18 and pnpm installed
- [ ] GitHub account (for OAuth)

## Step 1: Create GitHub OAuth App (Manual)

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Fill in:
   - **Application name**: Pixelflare (or your name)
   - **Homepage URL**: `https://app.yourdomain.com`
   - **Authorization callback URL**: Leave blank for now (we'll get this from Terraform)
4. Click "Register application"
5. Note the **Client ID**
6. Click "Generate a new client secret"
7. Copy the **Client Secret** (you won't see it again!)

## Step 2: Create Cloudflare API Token (Manual)

1. Go to https://dash.cloudflare.com/profile/api-tokens
2. Click "Create Token"
3. Use "Custom token" template
4. Set permissions:
   - **Account > Workers Scripts** > Edit
   - **Account > Workers KV Storage** > Edit
   - **Account > Workers R2 Storage** > Edit
   - **Account > D1** > Edit
   - **Account > Access: Apps and Policies** > Edit
   - **Account > Cloudflare Queues** > Edit
   - **Zone > DNS** > Edit
   - **Zone > Workers Routes** > Edit
5. Set zone resources to your domain
6. Create and copy the token

## Step 3: Configure Terraform

```bash
cd terraform

# Copy example config
cp terraform.tfvars.example terraform.tfvars

# Edit with your values
nano terraform.tfvars
```

Required values:
```hcl
cloudflare_api_token  = "your-token-from-step-2"
cloudflare_account_id = "found-in-cloudflare-dashboard-url"
domain                = "yourdomain.com"

github_oauth = {
  client_id     = "from-step-1"
  client_secret = "from-step-1"
}
```

## Step 4: Run Terraform

```bash
# Initialize (downloads providers)
terraform init

# Preview what will be created
terraform plan

# Create infrastructure
terraform apply
# Type 'yes' when prompted
```

## Step 5: Update GitHub OAuth Callback URL (Manual)

After `terraform apply`, run:
```bash
terraform output github_callback_url
```

1. Go back to your GitHub OAuth App settings
2. Update **Authorization callback URL** with this value
3. Save changes

## Step 6: Run Database Migrations

```bash
cd ..  # Back to project root

# Get database name from Terraform
cd terraform && terraform output d1_database_name && cd ..

# Run migrations
npx wrangler d1 migrations apply <database-name> --remote
```

## Step 7: Generate Wrangler Configuration

```bash
cd terraform
terraform output wrangler_config
```

Create `wrangler.toml` in project root with these values. Example:
```toml
name = "pixflare-production-api"
main = "packages/api/src/index.ts"
compatibility_date = "2024-11-01"

[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "<from output>"

[[d1_databases]]
binding = "DB"
database_name = "<from output>"
database_id = "<from output>"

[[kv_namespaces]]
binding = "KV_CACHE"
id = "<from output>"

[[queues.producers]]
binding = "VARIANT_QUEUE"
queue = "<from output>"

[vars]
CDN_PUBLIC_HOST = "<from output>"
API_HOST = "<from output>"
APP_HOST = "<from output>"
CF_ACCESS_AUD = "<from output>"
CF_ACCESS_CERTS_URL = "<from output>"

# Get secret separately
# terraform output -raw api_hash_secret
```

For secrets, use:
```bash
# Set secret (won't be in wrangler.toml)
terraform output -raw api_hash_secret | wrangler secret put API_HASH_SECRET
```

## Step 8: Deploy Worker Code

```bash
# From project root
wrangler deploy
```

## Step 9: Deploy Frontend (Manual - Choose One)

### Option A: Cloudflare Pages
```bash
cd packages/frontend
npx wrangler pages deploy dist --project-name=pixflare-app
```

### Option B: Vercel/Netlify
Deploy `packages/frontend` to your platform of choice.

### Option C: Add to Terraform
(Coming soon - can add `cloudflare_pages_project` resource)

## Step 10: Verify Setup

1. Visit `https://app.yourdomain.com` - Should redirect to GitHub login
2. After login, you should see your dashboard
3. Test API: `curl https://api.yourdomain.com/health`
4. Test CDN: Upload an image and access it

## Troubleshooting

### "Zone not found"
- Ensure domain is added to Cloudflare
- Check `cloudflare_account_id` is correct

### "Insufficient permissions"
- API token missing required scopes
- Recreate with all permissions listed in Step 2

### "GitHub OAuth error"
- Callback URL doesn't match exactly
- Client secret was copied incorrectly

### Database migration fails
- Check database ID matches Terraform output
- Ensure Worker has been deployed at least once

## Cleanup / Destroy

To remove all infrastructure:
```bash
cd terraform
terraform destroy
# Type 'yes' when prompted
```

**Warning**: This deletes all data (R2 images, D1 database, etc.)!

## Updating

To update infrastructure after changing `terraform.tfvars`:
```bash
terraform plan   # Review changes
terraform apply  # Apply changes
```

To update Worker code:
```bash
wrangler deploy
```
