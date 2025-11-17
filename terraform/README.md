# PixelFlare Terraform Infrastructure

Infrastructure as Code for deploying PixelFlare CDN to Cloudflare.


## Running the Terraform Configuration
1. Ensure you have [Terraform installed](https://developer.hashicorp.com/terraform/install) (version >= 1.5.0)
2. Run `terraform init` to initialize the configuration
3. Run `terraform plan` to preview changes
  - Set: `cloudflare_account_id`, `cloudflare_api_token`, `domain`, and any other variables in `terraform.tfvars`
4. Run `terraform apply` to create resources



### Troubleshooting

#### `Error: Module not installed`
Run `terraform init` to download required modules.

#### `Error: error creating workers queue: error from makeRequest`
Queues needs a Pro plan, $5/month. Either disable ques with `enable_queues=false`, or upgrade your Cloudflare account

#### `Resource already exists`
- Resource was created outside Terraform
- Import it: `terraform import module.storage.cloudflare_r2_bucket.images <bucket-id>`

#### `Invalid API token`
- Check token permissions
- Ensure token hasn't expired

#### `Zone not found`
- Verify domain is added to Cloudflare account
- Check account_id is correct





----

## Overview

This Terraform configuration provisions:
- **R2 Bucket** - Image storage
- **D1 Database** - Metadata and user data
- **KV Namespace** - Caching layer
- **Queues** - Variant generation processing
- **Workers** - API and CDN edge logic
- **Access** - Authentication with GitHub (optional)
- **DNS** - Custom domain configuration

## Prerequisites

1. **Cloudflare Account** with:
   - Workers Paid plan (for D1, R2, Queues)
   - Domain added to Cloudflare
   - API token with appropriate permissions

2. **Terraform** >= 1.5.0

3. **GitHub OAuth App** (if using GitHub authentication):
   - Create at https://github.com/settings/developers
   - Callback URL will be provided after first `terraform plan`

## Quick Start

### 1. Create API Token

Create a Cloudflare API token with these permissions:
- Account > Workers Scripts > Edit
- Account > Workers KV Storage > Edit
- Account > Workers R2 Storage > Edit
- Account > D1 > Edit
- Account > Access: Apps and Policies > Edit
- Zone > DNS > Edit
- Zone > Workers Routes > Edit

### 2. Create Configuration

```bash
cd terraform

# Copy example configuration
cp terraform.tfvars.example terraform.tfvars

# Edit with your values
vim terraform.tfvars
```

### 3. Initialize and Apply

```bash
# Initialize Terraform
terraform init

# Preview changes
terraform plan

# Apply infrastructure
terraform apply
```

### 4. Configure Wrangler

After applying, use the outputs to configure your `wrangler.toml`:

```bash
# View all outputs
terraform output

# Get specific values
terraform output wrangler_config
terraform output -raw api_hash_secret
```

### 5. Deploy Code

```bash
# From project root
cd ..
wrangler deploy --config wrangler.toml
```

## Configuration

### Minimal Setup (No Auth)

```hcl
# terraform.tfvars
cloudflare_api_token  = "your-api-token"
cloudflare_account_id = "your-account-id"
domain                = "example.com"
environment           = "production"

enable_access = false
```

### With GitHub Authentication

```hcl
# terraform.tfvars
cloudflare_api_token  = "your-api-token"
cloudflare_account_id = "your-account-id"
domain                = "example.com"
environment           = "production"

enable_access = true

github_oauth = {
  client_id     = "your-github-client-id"
  client_secret = "your-github-client-secret"
}

# Optional: restrict to specific users/domains
allowed_emails        = ["admin@example.com"]
allowed_email_domains = ["example.com"]
```

### Custom Subdomains

```hcl
subdomains = {
  app = "dashboard"  # dashboard.example.com
  api = "api"        # api.example.com
  cdn = "images"     # images.example.com
}
```

### Multi-Environment Setup

Use workspaces or separate tfvars files:

```bash
# Development
terraform workspace new dev
terraform apply -var-file=environments/dev.tfvars

# Production
terraform workspace new production
terraform apply -var-file=environments/production.tfvars
```

## Modules

### `modules/access`
Cloudflare Access configuration for authentication.
- GitHub Identity Provider
- Access Applications (frontend, API)
- Access Policies

### `modules/storage`
Data storage resources.
- R2 Bucket for images
- D1 Database for metadata
- KV Namespace for caching
- Queues for async processing

### `modules/workers`
Worker script configuration and bindings.
- Script with all bindings configured
- Custom domain routing
- Queue consumers

### `modules/dns`
DNS record management.
- Custom subdomain records
- Additional DNS entries

## Outputs

Key outputs for your application:

| Output | Description |
|--------|-------------|
| `cf_access_aud` | Access audience tag for wrangler.toml |
| `cf_access_certs_url` | Access certs URL for JWT validation |
| `github_callback_url` | Configure in GitHub OAuth App |
| `wrangler_config` | All values needed for wrangler.toml |
| `api_hash_secret` | Secret for API key hashing (sensitive) |

## State Management

For production, use remote state:

```hcl
# backend.tf
terraform {
  backend "s3" {
    bucket = "your-terraform-state"
    key    = "pixflare/terraform.tfstate"
    region = "us-east-1"
  }
}
```

Or Terraform Cloud:

```hcl
terraform {
  cloud {
    organization = "your-org"
    workspaces {
      name = "pixflare-production"
    }
  }
}
```

## Security Best Practices

1. **Never commit secrets** - Use environment variables or secret management
2. **Use remote state** - With encryption and access controls
3. **Review plans** - Always review before applying
4. **Rotate secrets** - Periodically rotate API_HASH_SECRET
5. **Least privilege** - API token should have minimal required permissions

## Troubleshooting

### Common Issues


### Useful Commands

```bash
# View current state
terraform show

# Refresh state from Cloudflare
terraform refresh

# Destroy specific resource
terraform destroy -target=module.access

# Import existing resource
terraform import <resource_address> <resource_id>
```


