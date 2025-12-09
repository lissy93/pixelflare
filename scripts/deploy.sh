#!/usr/bin/env bash
# Deploy - Full Deployment Orchestration
#
# Usage:
#   ./scripts/deploy.sh [environment] [options]
#
# Options:
#   --skip-terraform    Skip terraform apply
#   --skip-tests        Skip running tests
#   --skip-build        Skip build step
#   --skip-migrations   Skip database migrations
#   --skip-secrets      Skip setting secrets
#   --skip-smoke-tests  Skip post-deployment smoke tests
#   --workers-only      Deploy only Workers (skip frontend)
#   --frontend-only     Deploy only frontend (skip Workers)
#   --dry-run           Show what would be deployed without deploying
#
# Examples:
#   ./scripts/deploy.sh production
#   ./scripts/deploy.sh staging --skip-smoke-tests
#   ./scripts/deploy.sh dev --workers-only

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
TASKS_DIR="$SCRIPT_DIR/tasks"

source "$SCRIPT_DIR/lib/colors.sh"
source "$SCRIPT_DIR/lib/env-utils.sh"
source "$SCRIPT_DIR/lib/step-utils.sh"

ENV="${1:-production}"
SKIP_TESTS=false
SKIP_BUILD=false
SKIP_MIGRATIONS=false
SKIP_SECRETS=false
SKIP_SMOKE_TESTS=false
SKIP_TERRAFORM=false
WORKERS_ONLY=false
FRONTEND_ONLY=false
DRY_RUN=false

shift || true
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-tests) SKIP_TESTS=true; shift ;;
    --skip-build) SKIP_BUILD=true; shift ;;
    --skip-migrations) SKIP_MIGRATIONS=true; shift ;;
    --skip-secrets) SKIP_SECRETS=true; shift ;;
    --skip-smoke-tests) SKIP_SMOKE_TESTS=true; shift ;;
    --skip-terraform) SKIP_TERRAFORM=true; shift ;;
    --workers-only) WORKERS_ONLY=true; shift ;;
    --frontend-only) FRONTEND_ONLY=true; shift ;;
    --dry-run) DRY_RUN=true; shift ;;
    *) echo -e "${RED}Error: Unknown option '$1'${NC}"; exit 2 ;;
  esac
done

ENV_NAME=$(normalize_env "$ENV") || { echo -e "${RED}Error: Invalid environment '$ENV'${NC}"; exit 2; }

START_TIME=$(date +%s)

echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}Pixelflare CDN - Deployment${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "Environment: $ENV_NAME"
echo "Terraform:   $(if $SKIP_TERRAFORM; then echo "skipped"; else echo "yes"; fi)"
echo "Workers:     $(if $FRONTEND_ONLY; then echo "skipped"; else echo "yes"; fi)"
echo "Frontend:    $(if $WORKERS_ONLY; then echo "skipped"; else echo "yes"; fi)"
echo "Docs:        $(if $WORKERS_ONLY; then echo "skipped"; else echo "yes"; fi)"
echo "Tests:       $(if $SKIP_TESTS; then echo "skipped"; else echo "yes"; fi)"
echo "Migrations:  $(if $SKIP_MIGRATIONS; then echo "skipped"; else echo "yes"; fi)"
echo "Secrets:     $(if $SKIP_SECRETS; then echo "skipped"; else echo "yes"; fi)"
echo "Smoke tests: $(if $SKIP_SMOKE_TESTS; then echo "skipped"; else echo "yes"; fi)"
if $DRY_RUN; then
  echo -e "Mode:        ${YELLOW}DRY RUN${NC}"
fi
echo ""

cd "$ROOT_DIR"

run_step "Pre-flight checks" "$TASKS_DIR/01-preflight-checks.sh" || {
  echo ""
  echo -e "${RED}Pre-flight checks failed. Cannot proceed with deployment.${NC}"
  exit 2
}

if ! $SKIP_TERRAFORM; then
  if [[ -d "$ROOT_DIR/terraform" ]]; then
    run_step "Generate Terraform variables from .env" "$TASKS_DIR/02-env-to-tfvars.cjs" "true"
    run_step "Apply Terraform changes" "$TASKS_DIR/03-terraform-apply.sh" || exit 1
    run_step "Setup non-Terraform resources" "$TASKS_DIR/04-non-terraform-setup.sh" "true"
    run_step "Generate Wrangler configs" "$TASKS_DIR/05-generate-wrangler-config.cjs $ENV_NAME" "true"
  else
    echo ""
    echo -e "${YELLOW}⊙ SKIP${NC}  Terraform (directory not found)"
  fi
fi

run_step "Install dependencies and type check" "$TASKS_DIR/06-install-dependencies.sh" || exit 1

if ! $SKIP_TESTS; then
  run_step "Run tests" "pnpm test" || exit 1
fi

if ! $SKIP_BUILD; then
  run_step "Build packages" "$TASKS_DIR/07-build-packages.sh" || exit 1
fi

if ! $SKIP_MIGRATIONS && ! $FRONTEND_ONLY; then
  if [[ "$ENV_NAME" == "production" ]]; then
    run_step "Apply D1 migrations" "$TASKS_DIR/08-migrate-database.sh $ENV_NAME" || exit 1
  else
    echo ""
    echo -e "${YELLOW}⊙ SKIP${NC}  D1 migrations (not applicable for $ENV_NAME)"
  fi
fi

if ! $FRONTEND_ONLY; then
  run_step "Deploy Workers" "$TASKS_DIR/09-deploy-workers.sh $ENV_NAME" || exit 1
fi

if ! $WORKERS_ONLY; then
  run_step "Deploy Frontend" "$TASKS_DIR/10-deploy-frontend.sh" || exit 1
fi

if ! $WORKERS_ONLY; then
  run_step "Deploy Docs" "$TASKS_DIR/11-deploy-docs.sh" || exit 1
fi

if ! $SKIP_SECRETS && ! $FRONTEND_ONLY; then
  run_step "Set Worker secrets" "$TASKS_DIR/12-set-secrets.sh $ENV_NAME" "true"
fi

if ! $SKIP_SMOKE_TESTS; then
  echo ""
  echo -e "${BLUE}⏳ Waiting 10 seconds for deployment to propagate...${NC}"
  if ! $DRY_RUN; then
    sleep 10
  fi
  run_step "Smoke tests" "$TASKS_DIR/13-smoke-tests.sh $ENV_NAME" "true"
fi

END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))
MINUTES=$((DURATION / 60))
SECONDS=$((DURATION % 60))

echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}Deployment Summary${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "  Environment:      $ENV_NAME"
echo "  Steps completed:  $STEP_SUCCESS / $STEP_COUNT"
echo "  Steps failed:     $STEP_FAILED"
echo "  Duration:         ${MINUTES}m ${SECONDS}s"
echo ""

if [[ $STEP_FAILED -gt 0 ]]; then
  echo -e "${RED}✗ Deployment FAILED${NC}"
  echo ""
  exit 1
else
  echo -e "${GREEN}✓ Deployment SUCCESSFUL${NC}"
  echo ""

  if [[ "$ENV_NAME" == "production" ]]; then
    echo "Your application is now live! 🎉"
  else
    echo "Your $ENV_NAME environment has been updated!"
  fi
  echo ""
  exit 0
fi
