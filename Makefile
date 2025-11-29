.PHONY: help setup dev build test check deploy clean

.DEFAULT_GOAL := help

# Colors for help output
CYAN := \033[0;36m
GREEN := \033[0;32m
YELLOW := \033[1;33m
NC := \033[0m

help: ## Show this help message
	@echo "$(CYAN)PixelFlare CDN - Available Commands$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Quick Start:$(NC)"
	@echo "  make setup       # First-time setup"
	@echo "  make dev         # Start development"
	@echo "  make deploy      # Deploy to production (set up .env first!)"
	@echo ""

# ==============================================================================
# Setup & Configuration
# ==============================================================================

setup: ## Complete first-time setup (install deps, configure env)
	@echo "$(CYAN)Setting up PixelFlare CDN...$(NC)"
	@test -f .env || (echo "$(YELLOW)Creating .env from .env.example$(NC)" && cp .env.example .env)
	@pnpm install
	@echo "$(GREEN)✓ Dependencies installed$(NC)"
	@echo ""
	@echo "$(YELLOW)Next steps:$(NC)"
	@echo "  1. Edit .env with your Cloudflare credentials"
	@echo "  2. Run: make configure"
	@echo "  3. Run: make dev"

configure: ## Generate terraform.tfvars from .env
	@./scripts/tasks/02-env-to-tfvars.sh

preflight: ## Run pre-flight checks before deployment
	@./scripts/tasks/01-preflight-checks.sh

# ==============================================================================
# Development
# ==============================================================================

dev: ## Start local development servers (API + Frontend)
	@pnpm dev

dev-api: ## Start only API worker
	@pnpm --filter @pixflare/api dev

dev-frontend: ## Start only frontend dev server
	@pnpm --filter @pixflare/frontend dev

migrate: ## Apply local database migrations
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
# Infrastructure & Deployment
# ==============================================================================

tf-init: ## Initialize Terraform
	@cd terraform && terraform init

tf-plan: configure ## Plan Terraform changes
	@cd terraform && terraform plan

tf-apply: configure preflight ## Apply Terraform changes
	@cd terraform && terraform apply

deploy: preflight ## Full deployment (terraform + workers + frontend)
	@./scripts/deploy.sh production

deploy-dev: ## Deploy to dev environment
	@./scripts/deploy.sh dev --skip-tests

deploy-staging: ## Deploy to staging environment
	@./scripts/deploy.sh staging

deploy-workers: ## Deploy only workers (API + Gateway)
	@./scripts/deploy.sh production --workers-only --skip-terraform

deploy-frontend: ## Deploy only frontend
	@./scripts/deploy.sh production --frontend-only --skip-terraform

secrets: ## Set production secrets
	@./scripts/tasks/11-set-secrets.sh production

smoke-test: ## Run smoke tests against production
	@./scripts/tasks/12-smoke-tests.sh production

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

docs: ## Start documentation server
	@pnpm --filter @pixflare/docs dev

.SILENT: help
