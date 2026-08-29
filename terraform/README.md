# Pixelflare Terraform Infrastructure

Infrastructure as Code for deploying Pixelflare CDN to Cloudflare.


## Running the Terraform Configuration
1. Ensure you have [Terraform installed](https://developer.hashicorp.com/terraform/install) (version >= 1.11.0, needed for state locking)
2. Run `terraform init` to initialize the configuration
3. Run `terraform plan` to preview changes
  - Set: `cloudflare_account_id`, `cloudflare_api_token`, `domain`, and any other variables in `terraform.tfvars`
4. Run `terraform apply` to create resources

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

State is stored remotely in R2, so set up the backend first, see [State Management](#state-management)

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

State lives in a Cloudflare R2 bucket, configured in `backend.tf`.

> [!NOTE]
> Since the TF state holds the Terraform-generated secrets and every resource id, running against empty state would mint new keys and try to recreate the live D1, R2, KV and queue resources. So don't run against empty state once you're setup!

### One-time setup

#### 1. Create the bucket

   ```bash
   npx wrangler r2 bucket create pixflare-terraform-state
   ```
Keep it private (never give it a custom domain)


#### 2. Create the S3 credentials

In you're Cloudflare Dash, go to R2 Object Storage --> Manage API Tokens --> Account API Tokens --> Add New.
Give it Object Read & Write and scope it to the single `pixflare-terraform-state` bucket only.

Then copy the Access Key ID and Secret Access Key, and set these as env vars like:

```bash
AWS_ACCESS_KEY_ID='<r2 access key id>'
AWS_SECRET_ACCESS_KEY='<r2 secret access key>'
AWS_ENDPOINT_URL_S3='https://<cloudflare_account_id>.r2.cloudflarestorage.com'
```

Even though we're using R2, we need to use the standard Terraform S3 backend naming, so the env vars you need look like this

In GitHub these can be set as `TF_STATE_ACCESS_KEY_ID` and `TF_STATE_SECRET_ACCESS_KEY` as secrets, much easier.

#### 3. Copy any local state over (optional)
If you had local state, copy it over

```bash
set -a; source .env; set +a    # from the repo root
cd terraform
terraform init -migrate-state  # answer yes to copy local state to R2
```

Then confirm, by checking that plan shows no changes
```bash
terraform state list | wc -l   # expect the same count as before migrating
terraform plan                 # must report "No changes"
```

### Locking

`use_lockfile = true` writes a `.tflock` object using a conditional request, so two applies cannot start at once.
R2 supports the conditional write this relies on, but it is best effort rather than
a hard guarantee, which is why the deploy workflow also serialises runs with a `concurrency` group.
If a run ever fails writing the lock object, set `use_lockfile = false` in `backend.tf` and rely on that serialisation.

A crashed run can leave the lock behind. Release it with the lock id from the error message:

```bash
terraform force-unlock <lock-id>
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
