.PHONY: help setup dev build test check deploy update clean \
	preflight-checks env-to-tfvars terraform-apply non-terraform-setup \
	generate-wrangler install-dependencies build-packages migrate-database \
	deploy-workers deploy-frontend deploy-docs set-secrets smoke-tests \
	e2e-setup e2e

.DEFAULT_GOAL := help

# Colors for help output
CYAN := \033[0;36m
GREEN := \033[0;32m
YELLOW := \033[1;33m
NC := \033[0m

# Default environment
ENV ?= production

help: ## Show this help message
	@echo "$(CYAN)Pixelflare CDN - Available Commands$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-25s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Quick Start:$(NC)"
	@echo "  make setup       # First-time setup"
	@echo "  make dev         # Start development"
	@echo "  make deploy      # Deploy to production"
	@echo ""
	@echo "$(YELLOW)Environment:$(NC)"
	@echo "  ENV=production   # Set deployment environment (default)"
	@echo "  ENV=dev          # Development environment"
	@echo ""

# ==============================================================================
# Setup & Configuration
# ==============================================================================

setup: ## First-time setup (install deps, configure env)
	@echo "$(CYAN)Setting up Pixelflare CDN...$(NC)"
	@test -f .env || (echo "$(YELLOW)Creating .env from .env.example$(NC)" && cp .env.example .env)
	@pnpm install
	@echo "$(GREEN)✓ Dependencies installed$(NC)"
	@echo ""
	@echo "$(YELLOW)Next steps:$(NC)"
	@echo "  1. Edit .env with your Cloudflare credentials"
	@echo "  2. Run: make deploy"

# ==============================================================================
# Development
# ==============================================================================

setup-local: ## Setup local development environment
	@./scripts/setup-local.sh

dev: ## Start local development servers (API + Frontend)
	@pnpm dev

dev-api: ## Start only API worker
	@pnpm --filter @pixflare/api dev

dev-frontend: ## Start only frontend dev server
	@pnpm --filter @pixflare/frontend dev

migrate-local: ## Apply local database migrations
	@pnpm migrate:d1:local

db-explorer: ## Open Drizzle Studio to explore local database
	@echo "$(CYAN)Opening Drizzle Studio...$(NC)"
	@cd packages/database && pnpm drizzle-kit studio --config drizzle.local.config.ts

# ==============================================================================
# Build & Test
# ==============================================================================

build: ## Build all packages
	@pnpm build

test: ## Run all tests
	@pnpm test

e2e: ## Run E2E tests (requires PIXFLARE_API_TOKEN)
	@pnpm run test:e2e

e2e-setup: ## Setup E2E test dependencies
	@echo "$(CYAN)Setting up E2E tests...$(NC)"
	@test -f packages/e2e/.env || (echo "$(YELLOW)Creating packages/e2e/.env from .env.example$(NC)" && cp packages/e2e/.env.example packages/e2e/.env && echo "$(YELLOW)⚠️  Please add your PIXFLARE_API_TOKEN to packages/e2e/.env$(NC)")
	@pnpm --filter @pixflare/e2e-tests install
	@echo "$(GREEN)✓ E2E dependencies installed$(NC)"
	@echo ""
	@echo "$(YELLOW)To run E2E tests:$(NC)"
	@echo "  make e2e"

check: ## Run type-check, lint, format-check
	@echo "$(CYAN)Running checks...$(NC)"
	@pnpm type-check
	@pnpm lint
	@pnpm format:check
	@echo "$(GREEN)✓ All checks passed$(NC)"

lint: ## Run linters
	@pnpm lint

format: ## Format all code
	@pnpm format

# ==============================================================================
# Deployment
# ==============================================================================

deploy: ## Full deployment using deploy.sh (all steps)
	@./scripts/deploy.sh $(ENV)

update: ## Update from git and prepare for redeployment
	@echo "$(CYAN)Updating Pixelflare...$(NC)"
	@echo "$(YELLOW)Stashing local changes...$(NC)"
	@git stash
	@echo "$(YELLOW)Pulling latest changes from git...$(NC)"
	@git pull --rebase
	@echo "$(YELLOW)Re-applying local changes...$(NC)"
	@git stash pop 2>/dev/null || echo "No stashed changes to restore"
	@echo "$(YELLOW)Updating dependencies...$(NC)"
	@pnpm install
	@echo "$(YELLOW)Running type checks...$(NC)"
	@pnpm type-check
	@echo "$(GREEN)✓ Update complete$(NC)"
	@echo ""
	@echo "$(YELLOW)Next step:$(NC)"
	@echo "  make deploy      # Deploy updated version"

# ==============================================================================
# Individual deployment steps
# ==============================================================================
preflight-checks: ## Pre-flight checks
	@./scripts/tasks/01-preflight-checks.sh

env-to-tfvars: ## Generate Terraform variables from .env
	@./scripts/tasks/02-env-to-tfvars.cjs

terraform-apply: ## Apply Terraform changes
	@./scripts/tasks/03-terraform-apply.sh

non-terraform-setup: ## Setup non-Terraform resources
	@./scripts/tasks/04-non-terraform-setup.sh

generate-wrangler: ## Generate Wrangler configuration
	@./scripts/tasks/05-generate-wrangler-config.cjs $(ENV)

install-dependencies: ## Install dependencies and type check
	@./scripts/tasks/06-install-dependencies.sh

build-packages: ## Build all packages
	@./scripts/tasks/07-build-packages.sh

migrate-database: ## Run D1 database migrations
	@./scripts/tasks/08-migrate-database.sh $(ENV)

deploy-workers: ## Deploy Cloudflare Workers
	@./scripts/tasks/09-deploy-workers.sh $(ENV)

deploy-frontend: ## Deploy frontend to Cloudflare Pages
	@./scripts/tasks/10-deploy-frontend.sh

deploy-docs: ## Deploy docs site to Cloudflare Pages
	@./scripts/tasks/11-deploy-docs.sh

set-secrets: ## Set Worker secrets
	@./scripts/tasks/12-set-secrets.sh $(ENV)

smoke-tests: ## Run smoke tests
	@./scripts/tasks/13-smoke-tests.sh $(ENV)

# ==============================================================================
# Utilities
# ==============================================================================

docs-gen: ## Generate all reference documentation
	@node scripts/doc-gen/index.cjs

clean: ## Clean build artifacts and caches
	@echo "$(CYAN)Cleaning build artifacts...$(NC)"
	@find . -name "node_modules" -type d -prune -exec rm -rf {} + 2>/dev/null || true
	@find . -name ".turbo" -type d -prune -exec rm -rf {} + 2>/dev/null || true
	@find . -name "dist" -type d -prune -exec rm -rf {} + 2>/dev/null || true
	@rm -rf .svelte-kit 2>/dev/null || true
	@echo "$(GREEN)✓ Cleaned$(NC)"

reset: clean ## Reset project (clean + remove .env)
	@rm -f .env terraform/terraform.tfvars
	@echo "$(GREEN)✓ Project reset$(NC)"

.SILENT: help
