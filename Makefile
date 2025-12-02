.PHONY: help setup dev build test check deploy clean \
	01-preflight-checks 02-env-to-tfvars 03-terraform-apply 04-non-terraform-setup \
	05-generate-wrangler 06-install-dependencies 07-build-packages 08-migrate-database \
	09-deploy-workers 10-deploy-frontend 11-set-secrets 12-smoke-tests

.DEFAULT_GOAL := help

# Colors for help output
CYAN := \033[0;36m
GREEN := \033[0;32m
YELLOW := \033[1;33m
NC := \033[0m

# Default environment
ENV ?= production

help: ## Show this help message
	@echo "$(CYAN)PixelFlare CDN - Available Commands$(NC)"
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
	@echo "$(CYAN)Setting up PixelFlare CDN...$(NC)"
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

dev: ## Start local development servers (API + Frontend)
	@pnpm dev

dev-api: ## Start only API worker
	@pnpm --filter @pixflare/api dev

dev-frontend: ## Start only frontend dev server
	@pnpm --filter @pixflare/frontend dev

migrate-local: ## Apply local database migrations
	@pnpm migrate:d1:local

# ==============================================================================
# Build & Test
# ==============================================================================

build: ## Build all packages
	@pnpm build

test: ## Run all tests
	@pnpm test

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

deploy-dev: ## Deploy to dev environment
	@./scripts/deploy.sh dev --skip-tests

deploy-workers: ## Deploy only workers (skip frontend)
	@./scripts/deploy.sh $(ENV) --workers-only --skip-terraform

deploy-frontend: ## Deploy only frontend (skip workers)
	@./scripts/deploy.sh $(ENV) --frontend-only --skip-terraform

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

set-secrets: ## Set Worker secrets
	@./scripts/tasks/11-set-secrets.sh $(ENV)

smoke-tests: ## Run smoke tests
	@./scripts/tasks/12-smoke-tests.sh $(ENV)

# ==============================================================================
# Utilities
# ==============================================================================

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
