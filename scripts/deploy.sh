#!/usr/bin/env bash
# Deploy - Full Deployment Orchestration
#
# Orchestrates the complete deployment process:
# 1. Pre-flight checks (prerequisites, credentials)
# 2. Build and test
# 3. Database migrations
# 4. Worker deployment
# 5. Frontend deployment
# 6. Secret management
# 7. Smoke tests
#
# Usage:
#   ./scripts/deploy.sh [environment] [options]
#
# Options:
#   --skip-terraform    Skip terraform apply (use existing infrastructure)
#   --skip-tests        Skip running tests
#   --skip-build        Skip build step (use existing build)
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
#
# Exit codes:
#   0 - Deployment successful
#   1 - Deployment failed
#   2 - Pre-flight checks failed

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# Parse arguments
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
    --skip-tests)
      SKIP_TESTS=true
      shift
      ;;
    --skip-build)
      SKIP_BUILD=true
      shift
      ;;
    --skip-migrations)
      SKIP_MIGRATIONS=true
      shift
      ;;
    --skip-secrets)
      SKIP_SECRETS=true
      shift
      ;;
    --skip-smoke-tests)
      SKIP_SMOKE_TESTS=true
      shift
      ;;
    --skip-terraform)
      SKIP_TERRAFORM=true
      shift
      ;;
    --workers-only)
      WORKERS_ONLY=true
      shift
      ;;
    --frontend-only)
      FRONTEND_ONLY=true
      shift
      ;;
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    *)
      echo -e "${RED}Error: Unknown option '$1'${NC}"
      exit 2
      ;;
  esac
done

# Validate environment
case "$ENV" in
  prod|production)
    ENV_NAME="production"
    ;;
  staging)
    ENV_NAME="staging"
    ;;
  dev|development)
    ENV_NAME="dev"
    ;;
  *)
    echo -e "${RED}Error: Invalid environment '$ENV'. Use 'production', 'staging', or 'dev'.${NC}"
    exit 2
    ;;
esac

# Deployment state tracking
STEP_COUNT=0
STEP_SUCCESS=0
STEP_FAILED=0
START_TIME=$(date +%s)

echo ""
echo "======================================================================"
echo "  PixelFlare CDN - Deployment"
echo "======================================================================"
echo ""
echo "Environment: $ENV_NAME"
echo "Terraform:   $(if $SKIP_TERRAFORM; then echo "skipped"; else echo "yes"; fi)"
echo "Workers:     $(if $FRONTEND_ONLY; then echo "skipped"; else echo "yes"; fi)"
echo "Frontend:    $(if $WORKERS_ONLY; then echo "skipped"; else echo "yes"; fi)"
echo "Tests:       $(if $SKIP_TESTS; then echo "skipped"; else echo "yes"; fi)"
echo "Migrations:  $(if $SKIP_MIGRATIONS; then echo "skipped"; else echo "yes"; fi)"
echo "Secrets:     $(if $SKIP_SECRETS; then echo "skipped"; else echo "yes"; fi)"
echo "Smoke tests: $(if $SKIP_SMOKE_TESTS; then echo "skipped"; else echo "yes"; fi)"
if $DRY_RUN; then
  echo -e "Mode:        ${YELLOW}DRY RUN${NC}"
fi
echo ""

# Step execution helper
run_step() {
  local step_name="$1"
  local step_command="$2"
  local allow_failure="${3:-false}"

  STEP_COUNT=$((STEP_COUNT + 1))

  echo ""
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${CYAN}Step $STEP_COUNT: $step_name${NC}"
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo ""

  if $DRY_RUN; then
    echo -e "${YELLOW}[DRY RUN]${NC} Would execute: $step_command"
    echo -e "${BLUE}⊙ SKIP${NC}  (dry run mode)"
    return 0
  fi

  if eval "$step_command"; then
    echo ""
    echo -e "${GREEN}✓ SUCCESS${NC}  $step_name"
    STEP_SUCCESS=$((STEP_SUCCESS + 1))
    return 0
  else
    echo ""
    if $allow_failure; then
      echo -e "${YELLOW}⚠ WARNING${NC}  $step_name (non-critical failure)"
      STEP_SUCCESS=$((STEP_SUCCESS + 1))
      return 0
    else
      echo -e "${RED}✗ FAILED${NC}  $step_name"
      STEP_FAILED=$((STEP_FAILED + 1))
      return 1
    fi
  fi
}

# Pre-flight checks
cd "$ROOT_DIR"

run_step "Pre-flight checks" "$SCRIPT_DIR/preflight-check.sh" || {
  echo ""
  echo -e "${RED}Pre-flight checks failed. Cannot proceed with deployment.${NC}"
  echo ""
  exit 2
}

# Apply terraform changes (infrastructure)
if ! $SKIP_TERRAFORM; then
  if [[ -d "$ROOT_DIR/terraform" ]]; then
    # Generate terraform.tfvars from .env before applying
    if [[ -f "$ROOT_DIR/.env" && -f "$SCRIPT_DIR/env-to-tfvars.sh" ]]; then
      run_step "Generate Terraform variables from .env" "$SCRIPT_DIR/env-to-tfvars.sh" "true"
    fi
    run_step "Apply Terraform changes" "cd $ROOT_DIR/terraform && terraform apply -auto-approve" || exit 1
    # Setup non-Terraform resources (Vectorize, R2 custom domain, etc.)
    if [[ -f "$ROOT_DIR/scripts/non-terraform-commands.sh" ]]; then
      run_step "Setup non-Terraform resources" "$ROOT_DIR/scripts/non-terraform-commands.sh $ENV_NAME" "true"
    fi
    # Generate/update wrangler configs after terraform changes
    if [[ -f "$ROOT_DIR/scripts/generate-wrangler-config.sh" ]]; then
      run_step "Generate Wrangler configs" "$ROOT_DIR/scripts/generate-wrangler-config.sh $ENV_NAME" "true"
    fi
  else
    echo ""
    echo -e "${YELLOW}⊙ SKIP${NC}  Terraform (directory not found)"
  fi
fi

# Install dependencies (if needed)
if [[ ! -d "node_modules" ]]; then
  run_step "Install dependencies" "pnpm install --frozen-lockfile" || exit 1
fi

# Type checking
if ! $SKIP_TESTS && ! $SKIP_BUILD; then
  run_step "Type checking" "pnpm type-check" || exit 1
fi

# Run tests
if ! $SKIP_TESTS; then
  run_step "Run tests" "pnpm test" || exit 1
fi

# Build packages
if ! $SKIP_BUILD; then
  run_step "Build packages" "pnpm build" || exit 1
fi

# Apply database migrations
if ! $SKIP_MIGRATIONS && ! $FRONTEND_ONLY; then
  if [[ "$ENV_NAME" == "production" ]]; then
    run_step "Apply D1 migrations" "pnpm migrate:d1" || exit 1
  else
    echo ""
    echo -e "${YELLOW}⊙ SKIP${NC}  D1 migrations (not applicable for $ENV_NAME)"
  fi
fi

# Deploy Workers
if ! $FRONTEND_ONLY; then
  run_step "Deploy API Worker" "pnpm --filter @pixflare/api run deploy" || exit 1

  # Gateway is typically only deployed to production
  if [[ "$ENV_NAME" == "production" ]]; then
    run_step "Deploy Gateway Worker" "pnpm --filter @pixflare/gateway run deploy" "true"
  fi
fi

# Deploy Frontend
if ! $WORKERS_ONLY; then
  run_step "Deploy Frontend" "pnpm --filter @pixflare/frontend run deploy" || exit 1
fi

# Set Worker secrets
if ! $SKIP_SECRETS && ! $FRONTEND_ONLY; then
  run_step "Set Worker secrets" "$SCRIPT_DIR/set-secrets.sh $ENV_NAME --from-terraform" "true"
fi

# Run smoke tests
if ! $SKIP_SMOKE_TESTS; then
  # Give deployment a moment to propagate
  echo ""
  echo -e "${BLUE}⏳ Waiting 10 seconds for deployment to propagate...${NC}"
  if ! $DRY_RUN; then
    sleep 10
  fi

  run_step "Smoke tests" "$SCRIPT_DIR/smoke-tests.sh $ENV_NAME" "true"
fi

# Deployment summary
END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))
MINUTES=$((DURATION / 60))
SECONDS=$((DURATION % 60))

echo ""
echo "======================================================================"
echo "  Deployment Summary"
echo "======================================================================"
echo ""
echo "  Environment:      $ENV_NAME"
echo "  Steps completed:  $STEP_SUCCESS / $STEP_COUNT"
echo "  Steps failed:     $STEP_FAILED"
echo "  Duration:         ${MINUTES}m ${SECONDS}s"
echo ""

if [[ $STEP_FAILED -gt 0 ]]; then
  echo -e "${RED}✗ Deployment FAILED${NC}"
  echo ""
  echo "Review the errors above and try again."
  echo ""
  exit 1
else
  echo -e "${GREEN}✓ Deployment SUCCESSFUL${NC}"
  echo ""

  if [[ "$ENV_NAME" == "production" ]]; then
    echo "Your application is now live! 🎉"
    echo ""
    echo "Next steps:"
    echo "  - Visit your application URL"
    echo "  - Check the smoke test results above"
    echo "  - Monitor logs: wrangler tail"
    echo ""
  else
    echo "Your $ENV_NAME environment has been updated!"
    echo ""
  fi

  exit 0
fi
