# Scripts Reference

This document describes all scripts in the PixelFlare CDN project, when to use them, and how they fit into the deployment workflow.

## Table of Contents

- [Overview](#overview)
- [Development Scripts](#development-scripts)
- [Deployment Scripts](#deployment-scripts)
- [Testing & Verification](#testing--verification)
- [Infrastructure Scripts](#infrastructure-scripts)
- [Package Scripts](#package-scripts)
- [Workflow Diagrams](#workflow-diagrams)

## Overview

Scripts are organized into several categories:

- **Development** - Local development environment setup and utilities
- **Deployment** - Production deployment orchestration and automation
- **Testing** - Verification and validation scripts
- **Infrastructure** - Terraform integration and configuration generation
- **Package-specific** - Scripts for individual packages

## Development Scripts

### `scripts/setup-local.js`

**Purpose**: Sets up local development environment

**When to run**:
- First time setting up the project
- After wiping local database (`.wrangler/state/`)
- When resetting development environment

**What it does**:
1. Creates `.dev.vars` file with local development secrets
2. Applies D1 database migrations locally
3. Provides next steps for development

**Usage**:
```bash
pnpm setup:local
# or
node scripts/setup-local.js
```

**Dependencies**:
- `wrangler` CLI
- `packages/api/wrangler.dev.toml`
- D1 migrations in `packages/database/migrations/`

**Outputs**:
- `.dev.vars` file (if not exists)
- Local D1 database with applied migrations

---

### `pnpm dev`

**Purpose**: Starts all development servers concurrently

**When to run**:
- During active development
- After `pnpm setup:local`

**What it does**:
1. Starts API Worker dev server (`:8787`)
2. Starts Frontend SvelteKit dev server (`:5173`)
3. Starts Gateway Worker dev server (`:8788`) - optional

**Usage**:
```bash
pnpm dev
```

**Available individually**:
```bash
pnpm --filter @pixflare/api run dev      # API only
pnpm --filter @pixflare/frontend run dev # Frontend only
pnpm --filter @pixflare/gateway run dev  # Gateway only
```

## Deployment Scripts

### `scripts/deploy.sh` ⭐ **PRIMARY DEPLOYMENT SCRIPT**

**Purpose**: Full deployment orchestration from start to finish

**When to run**:
- Production deployments
- Staging deployments
- Any complete environment deployment

**What it does**:
1. Pre-flight checks (credentials, tools, config)
2. Install dependencies (if needed)
3. Type checking
4. Run tests
5. Build packages
6. Apply database migrations
7. Deploy Workers (API, Gateway)
8. Deploy Frontend (Cloudflare Pages)
9. Set Worker secrets
10. Run smoke tests

**Usage**:
```bash
# Full production deployment
./scripts/deploy.sh production

# Staging with custom options
./scripts/deploy.sh staging --skip-smoke-tests

# Deploy only workers
./scripts/deploy.sh production --workers-only

# Dry run (show what would happen)
./scripts/deploy.sh production --dry-run
```

**Options**:
- `--skip-tests` - Skip running tests
- `--skip-build` - Skip build step (use existing)
- `--skip-migrations` - Skip database migrations
- `--skip-secrets` - Skip setting secrets
- `--skip-smoke-tests` - Skip post-deployment verification
- `--workers-only` - Deploy only Workers
- `--frontend-only` - Deploy only Frontend
- `--dry-run` - Show what would be deployed

**Exit codes**:
- `0` - Deployment successful
- `1` - Deployment failed
- `2` - Pre-flight checks failed

**Dependencies**:
- All other scripts (preflight, smoke-tests, set-secrets)
- `wrangler` CLI
- `pnpm`
- Built packages

---

### `scripts/set-secrets.sh`

**Purpose**: Manages Worker secrets (sensitive environment variables)

**When to run**:
- After infrastructure deployment (Terraform)
- When rotating secrets
- When secrets are missing or incorrect

**What it does**:
1. Reads secrets from Terraform outputs or prompts interactively
2. Validates secret format
3. Sets secrets via `wrangler secret put`
4. Reports success/failure for each secret

**Usage**:
```bash
# From Terraform outputs (default)
./scripts/set-secrets.sh production

# Interactive mode (prompt for each)
./scripts/set-secrets.sh staging --interactive

# Set only a specific secret
./scripts/set-secrets.sh production --secret API_HASH_SECRET

# Validate that secrets are set
./scripts/set-secrets.sh production --validate-only
```

**Secrets managed**:
- `API_HASH_SECRET` (required) - API token hashing
- `TURNSTILE_SECRET_KEY` (required) - Cloudflare Turnstile
- `GITHUB_OAUTH_CLIENT_SECRET` (optional) - GitHub OAuth

**Dependencies**:
- `wrangler` CLI
- Terraform outputs (for `--from-terraform` mode)
- `packages/api/wrangler.production.toml`

---

### `pnpm deploy`

**Purpose**: Deploys all packages using workspace scripts

**When to run**:
- Quick deployment after code changes (assumes tests/build done)
- From CI/CD pipelines
- When you want granular control

**What it does**:
1. Runs `deploy` script in each package sequentially
2. Respects package dependencies

**Usage**:
```bash
# Deploy all packages
pnpm deploy

# Deploy specific package
pnpm --filter @pixflare/api run deploy
pnpm --filter @pixflare/frontend run deploy
pnpm --filter @pixflare/gateway run deploy
```

**Note**: This does NOT run tests, migrations, or secrets. Use `scripts/deploy.sh` for complete deployment.

## Testing & Verification

### `scripts/smoke-tests.sh`

**Purpose**: Post-deployment verification testing

**When to run**:
- After deployment (automatically via `deploy.sh`)
- Manual verification after infrastructure changes
- Debugging production issues

**What it does**:
Tests the following endpoints:
1. ✓ Public health endpoint
2. ✓ API health endpoint
3. ✓ API documentation
4. ✓ OpenAPI specification
5. ✓ Frontend accessibility
6. ✓ Auth endpoint responds
7. ✓ CORS headers present
8. ✓ CDN endpoint responds

**Usage**:
```bash
# Test production
./scripts/smoke-tests.sh production

# Test staging
./scripts/smoke-tests.sh staging

# Test local development
./scripts/smoke-tests.sh local
```

**Environment support**:
- `production` - `pixelflare.cc` (or `$DOMAIN`)
- `staging` - `staging.pixelflare.cc`
- `dev` - `dev.pixelflare.cc`
- `local` - `localhost:8787`

**Exit codes**:
- `0` - All tests passed
- `1` - One or more tests failed

**Dependencies**:
- `curl`
- `jq` (optional, for JSON validation)

---

### `pnpm test`

**Purpose**: Runs all unit and integration tests

**When to run**:
- Before committing code
- Before deployment
- During CI/CD

**What it does**:
1. Runs tests in all packages
2. Reports coverage (if configured)

**Usage**:
```bash
# Run all tests
pnpm test

# Run tests for specific package
pnpm --filter @pixflare/api run test
```

---

### `pnpm type-check`

**Purpose**: TypeScript type checking across all packages

**When to run**:
- Before committing code
- Before deployment
- During development

**Usage**:
```bash
pnpm type-check
```

## Infrastructure Scripts

### `scripts/preflight-check.sh`

**Purpose**: Validates prerequisites before deployment

**When to run**:
- Automatically by `deploy.sh`
- Before manual deployment steps
- When troubleshooting setup issues

**What it does**:
Validates:
1. ✓ Required tools installed (`wrangler`, `terraform`, `jq`, `curl`)
2. ✓ Cloudflare credentials configured
3. ✓ API token has required permissions
4. ✓ Domain is added to Cloudflare account
5. ✓ Wrangler config exists
6. ✓ `.env` file configured

**Usage**:
```bash
./scripts/preflight-check.sh
```

**Exit codes**:
- `0` - All checks passed
- `1` - One or more checks failed

---

### `scripts/generate-wrangler-config.sh`

**Purpose**: Generates `wrangler.production.toml` from Terraform outputs

**When to run**:
- After `terraform apply`
- Automatically via GitHub Actions
- After infrastructure changes

**What it does**:
1. Reads Terraform outputs (D1, R2, KV, Queue IDs)
2. Generates complete `wrangler.production.toml`
3. Includes all necessary bindings and configuration

**Usage**:
```bash
# Generate production config
./scripts/generate-wrangler-config.sh production

# Generate staging config
./scripts/generate-wrangler-config.sh staging
```

**Dependencies**:
- `terraform` CLI
- Applied Terraform state
- `jq`

**Outputs**:
- `packages/api/wrangler.production.toml`
- `packages/api/wrangler.staging.toml`

---

### `scripts/env-to-tfvars.sh`

**Purpose**: Converts `.env` file to `terraform.tfvars`

**When to run**:
- After updating `.env` file
- Before `terraform apply`
- When managing multiple environments

**What it does**:
1. Parses `.env` file
2. Generates properly formatted `terraform.tfvars`
3. Validates required variables

**Usage**:
```bash
./scripts/env-to-tfvars.sh
```

**Dependencies**:
- `.env` file in root directory

**Outputs**:
- `terraform/terraform.tfvars`

**⚠️ Security**: Both input and output files are gitignored

## Package Scripts

### API Worker (`packages/api`)

```bash
pnpm --filter @pixflare/api run dev        # Start dev server
pnpm --filter @pixflare/api run build      # Build for production
pnpm --filter @pixflare/api run deploy     # Deploy to Cloudflare
pnpm --filter @pixflare/api run type-check # TypeScript checking
pnpm --filter @pixflare/api run test       # Run tests
```

### Frontend (`packages/frontend`)

```bash
pnpm --filter @pixflare/frontend run dev        # Start dev server
pnpm --filter @pixflare/frontend run build      # Build for production
pnpm --filter @pixflare/frontend run deploy     # Deploy to Pages
pnpm --filter @pixflare/frontend run type-check # TypeScript + Svelte checking
pnpm --filter @pixflare/frontend run preview    # Preview production build
```

### Gateway Worker (`packages/gateway`)

```bash
pnpm --filter @pixflare/gateway run dev     # Start dev server
pnpm --filter @pixflare/gateway run deploy  # Deploy to Cloudflare
```

### Database (`packages/database`)

```bash
# Apply migrations locally
npx wrangler d1 migrations apply pixflare-db-local --local --config packages/api/wrangler.dev.toml

# Apply migrations to production
pnpm migrate:d1

# Create new migration
npx wrangler d1 migrations create DB migration_name --config packages/api/wrangler.production.toml
```

## Workflow Diagrams

### First-Time Setup

```
1. Fork repository
2. Clone repository
3. Install dependencies (pnpm install)
4. Create .env file
   └─> See docs/ENVIRONMENT_VARIABLES.md
5. Run preflight checks
   └─> ./scripts/preflight-check.sh
6. Set up local environment
   └─> pnpm setup:local
7. Start development
   └─> pnpm dev
```

### Local Development

```
pnpm dev
  ├─> API Worker (localhost:8787)
  ├─> Frontend (localhost:5173)
  └─> Gateway Worker (localhost:8788)

Make changes → Save → Hot reload ✓
```

### Production Deployment (Automated)

```
./scripts/deploy.sh production
  ├─> 1. Preflight checks
  ├─> 2. Install dependencies
  ├─> 3. Type checking
  ├─> 4. Run tests
  ├─> 5. Build packages
  ├─> 6. Apply migrations
  ├─> 7. Deploy Workers
  ├─> 8. Deploy Frontend
  ├─> 9. Set secrets
  └─> 10. Smoke tests
```

### Production Deployment (Manual)

```
1. Run preflight checks
   └─> ./scripts/preflight-check.sh

2. Deploy infrastructure (if needed)
   └─> cd terraform && terraform apply

3. Generate wrangler config
   └─> ./scripts/generate-wrangler-config.sh production

4. Build packages
   └─> pnpm build

5. Apply migrations
   └─> pnpm migrate:d1

6. Deploy packages
   └─> pnpm deploy

7. Set secrets
   └─> ./scripts/set-secrets.sh production

8. Run smoke tests
   └─> ./scripts/smoke-tests.sh production
```

### Infrastructure Changes

```
1. Update Terraform files
   └─> terraform/*.tf

2. Plan changes
   └─> cd terraform && terraform plan

3. Apply changes
   └─> terraform apply

4. Regenerate wrangler config
   └─> ./scripts/generate-wrangler-config.sh production

5. Update secrets (if needed)
   └─> ./scripts/set-secrets.sh production

6. Redeploy workers
   └─> pnpm --filter @pixflare/api run deploy
```

## Quick Reference

### Common Tasks

| Task | Command |
|------|---------|
| First-time setup | `pnpm setup:local` |
| Start development | `pnpm dev` |
| Run tests | `pnpm test` |
| Type check | `pnpm type-check` |
| Build all | `pnpm build` |
| Deploy all (automated) | `./scripts/deploy.sh production` |
| Deploy all (manual) | `pnpm deploy` |
| Smoke tests | `./scripts/smoke-tests.sh production` |
| Set secrets | `./scripts/set-secrets.sh production` |
| Preflight checks | `./scripts/preflight-check.sh` |

### Environment Variables

Three types of configuration:
1. **Non-sensitive** - In `wrangler.toml` (checked into git)
2. **Sensitive** - Set via `wrangler secret put` (never in git)
3. **Build-time** - In `.env` for frontend builds (gitignored)

See [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) for complete reference.

### Getting Help

- **Documentation**: `pnpm docs:dev`
- **Script issues**: Check script output for troubleshooting steps
- **GitHub**: [Issues](https://github.com/lissy93/pixflare/issues) and [Discussions](https://github.com/lissy93/pixelflare/discussions)

## Script Maintenance

### Adding New Scripts

1. Create script in `scripts/` directory
2. Make executable: `chmod +x scripts/your-script.sh`
3. Add usage documentation in script header
4. Update this document with script details
5. Add to appropriate workflow (if applicable)

### Testing Scripts

```bash
# Test with dry-run flag (if available)
./scripts/deploy.sh production --dry-run

# Test with local environment
./scripts/smoke-tests.sh local

# Test individual steps
./scripts/preflight-check.sh
```

### Best Practices

- ✓ Always include usage documentation in script
- ✓ Use proper exit codes (0=success, 1=failure, 2=invalid args)
- ✓ Provide colored output for readability
- ✓ Validate inputs and prerequisites
- ✓ Make scripts idempotent where possible
- ✓ Include --dry-run for destructive operations
- ✓ Log progress and errors clearly
