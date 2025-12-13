---
title: Quick Start
description: Deploy Pixelflare in under 30 minutes
priority: 10
featured: true
head:
  - - meta
    - name: og:title
      content: Pixelflare Quick Start
---

# Quick Start

<UnderDevelopment />

Get your Pixelflare instance running in approximately 30 minutes using our automated setup.

## Step 1: Fork the Repository

Fork the Pixelflare repository to your GitHub account:

[Fork on GitHub](https://github.com/lissy93/pixelflare/fork)

## Step 2: Clone and Install

```bash
git clone https://github.com/YOUR-USERNAME/pixelflare.git
cd pixelflare
pnpm install
```

## Step 3: Configure Environment

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your Cloudflare details:

<EnvVariable
  name="CLOUDFLARE_API_TOKEN"
  required
  secret
  description="Cloudflare API token with appropriate permissions"
  example="abc123..."
/>

<EnvVariable
  name="CLOUDFLARE_ACCOUNT_ID"
  required
  description="Your Cloudflare account ID"
  example="dddd53d1ca3de19f..."
/>

<EnvVariable
  name="DOMAIN"
  required
  description="Your root domain (must be added to Cloudflare)"
  example="pixelflare.cc"
/>

See the [Environment Variables guide](/deploy/config/) for all options.

## Step 4: Deploy Infrastructure

```bash
cd terraform
terraform init
terraform plan
terraform apply
```

## Step 5: Configure Secrets

```bash
# Generate secrets
API_SECRET=$(openssl rand -hex 32)
UPLOAD_SECRET=$(openssl rand -hex 32)

# Set in Workers
echo $API_SECRET | wrangler secret put API_HASH_SECRET
echo $UPLOAD_SECRET | wrangler secret put UPLOAD_TOKEN_SECRET
```

## Step 6: Deploy Application

```bash
pnpm deploy
```

## Step 7: Verify

Visit your deployed instance:

- **App**: `https://app.yourdomain.com`
- **API**: `https://api.yourdomain.com/health`

## Next Steps

- [Configure Turnstile](/deploy/config/turnstile) - Add bot protection
- [Set up Analytics](/deploy/config/analytics) - Track usage
- [Enable Custom Domains](/deploy/config/custom-domains) - User subdomains

## Troubleshooting

Having issues? Check the [Troubleshooting Guide](/deploy/troubleshooting).
