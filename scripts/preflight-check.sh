#!/usr/bin/env bash
# Pre-flight validation for PixelFlare CDN deployment
# Checks that all prerequisites are met before running Terraform
#
# Usage: ./scripts/preflight-check.sh

set -euo pipefail

# Colors (with fallback for non-interactive terminals)
if [[ -t 1 ]]; then
  RED='\033[0;31m'
  GREEN='\033[0;32m'
  YELLOW='\033[1;33m'
  NC='\033[0m'
else
  RED=''
  GREEN=''
  YELLOW=''
  NC=''
fi

# Counters
ERRORS=0
WARNINGS=0

# Resolve script location and project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
TERRAFORM_DIR="$ROOT_DIR/terraform"

# Helper functions
check_pass() {
  printf "${GREEN}✓${NC} %s\n" "$1"
}

check_fail() {
  printf "${RED}✗${NC} %s\n" "$1"
  ERRORS=$((ERRORS + 1))
}

check_warn() {
  printf "${YELLOW}⚠${NC} %s\n" "$1"
  WARNINGS=$((WARNINGS + 1))
}

info() {
  printf "  %s\n" "$1"
}

echo "🚀 PixelFlare CDN Pre-flight Check"
echo "===================================="
echo ""

# 1. Check required tools
echo "1. Checking required tools..."

if command -v terraform &> /dev/null; then
  if command -v jq &> /dev/null; then
    TF_VERSION=$(terraform version -json 2>/dev/null | jq -r '.terraform_version // "unknown"')
  else
    TF_VERSION="(version check requires jq)"
  fi
  check_pass "Terraform installed ($TF_VERSION)"
else
  check_fail "Terraform not installed - https://terraform.io/downloads"
fi

if command -v jq &> /dev/null; then
  check_pass "jq installed"
else
  check_fail "jq not installed - required for config generation"
fi

if command -v curl &> /dev/null; then
  check_pass "curl installed"
else
  check_fail "curl not installed"
fi

if command -v npx &> /dev/null; then
  check_pass "Node.js/npx installed"
else
  check_fail "Node.js not installed - https://nodejs.org"
fi

echo ""

# 2. Check environment configuration
echo "2. Checking environment configuration..."

# Initialize variables
CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-}"
CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"
DOMAIN="${DOMAIN:-}"
GITHUB_OAUTH_CLIENT_ID="${GITHUB_OAUTH_CLIENT_ID:-}"
GITHUB_OAUTH_CLIENT_SECRET="${GITHUB_OAUTH_CLIENT_SECRET:-}"
TURNSTILE_SITE_KEY="${TURNSTILE_SITE_KEY:-}"
TURNSTILE_SECRET_KEY="${TURNSTILE_SECRET_KEY:-}"
ENABLE_QUEUES="${ENABLE_QUEUES:-true}"

if [[ -f "$ROOT_DIR/.env" ]]; then
  check_pass ".env file exists"
  # shellcheck source=/dev/null
  set -a
  source "$ROOT_DIR/.env"
  set +a
else
  check_warn ".env file not found - using terraform.tfvars directly"
fi

if [[ -f "$TERRAFORM_DIR/terraform.tfvars" ]]; then
  check_pass "terraform.tfvars exists"
  # Extract values if not already set from .env
  if [[ -z "$CLOUDFLARE_API_TOKEN" ]]; then
    CLOUDFLARE_API_TOKEN=$(grep -E '^\s*cloudflare_api_token\s*=' "$TERRAFORM_DIR/terraform.tfvars" | sed 's/.*=\s*"\(.*\)".*/\1/' || true)
  fi
  if [[ -z "$CLOUDFLARE_ACCOUNT_ID" ]]; then
    CLOUDFLARE_ACCOUNT_ID=$(grep -E '^\s*cloudflare_account_id\s*=' "$TERRAFORM_DIR/terraform.tfvars" | sed 's/.*=\s*"\(.*\)".*/\1/' || true)
  fi
  if [[ -z "$DOMAIN" ]]; then
    DOMAIN=$(grep -E '^\s*domain\s*=' "$TERRAFORM_DIR/terraform.tfvars" | sed 's/.*=\s*"\(.*\)".*/\1/' || true)
  fi
else
  check_warn "terraform.tfvars not found - run ./scripts/env-to-tfvars.sh first"
fi

echo ""

# 3. Validate required variables
echo "3. Validating required configuration..."

if [[ -n "$CLOUDFLARE_API_TOKEN" && "$CLOUDFLARE_API_TOKEN" != "your_api_token_here" ]]; then
  check_pass "CLOUDFLARE_API_TOKEN is set"
else
  check_fail "CLOUDFLARE_API_TOKEN not set or is placeholder"
fi

if [[ -n "$CLOUDFLARE_ACCOUNT_ID" && "$CLOUDFLARE_ACCOUNT_ID" != "your_account_id_here" ]]; then
  check_pass "CLOUDFLARE_ACCOUNT_ID is set"
else
  check_fail "CLOUDFLARE_ACCOUNT_ID not set or is placeholder"
fi

if [[ -n "$DOMAIN" && "$DOMAIN" != "example.com" ]]; then
  check_pass "DOMAIN is set: $DOMAIN"
else
  check_fail "DOMAIN not set or is placeholder (example.com)"
fi

echo ""

# 4. Validate Cloudflare API token
echo "4. Validating Cloudflare API token..."

if [[ -n "$CLOUDFLARE_API_TOKEN" && "$CLOUDFLARE_API_TOKEN" != "your_api_token_here" ]]; then
  # Test token validity
  TOKEN_VERIFY=$(curl -s --max-time 10 -X GET "https://api.cloudflare.com/client/v4/user/tokens/verify" \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    -H "Content-Type: application/json" 2>/dev/null || echo '{"success": false}')

  if echo "$TOKEN_VERIFY" | jq -e '.success == true' &> /dev/null; then
    TOKEN_STATUS=$(echo "$TOKEN_VERIFY" | jq -r '.result.status // "unknown"')
    if [[ "$TOKEN_STATUS" == "active" ]]; then
      check_pass "API token is valid and active"
    else
      check_fail "API token status: $TOKEN_STATUS"
    fi
  else
    ERROR_MSG=$(echo "$TOKEN_VERIFY" | jq -r '.errors[0].message // "Connection failed or invalid response"')
    check_fail "API token validation failed: $ERROR_MSG"
  fi
else
  check_warn "Skipping API token validation (not set)"
fi

echo ""

# 5. Check domain exists in Cloudflare
echo "5. Checking domain configuration..."

if [[ -n "$CLOUDFLARE_API_TOKEN" && -n "$DOMAIN" && "$DOMAIN" != "example.com" ]]; then
  ZONE_CHECK=$(curl -s --max-time 10 -X GET "https://api.cloudflare.com/client/v4/zones?name=$DOMAIN" \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    -H "Content-Type: application/json" 2>/dev/null || echo '{"result_info": {"count": 0}}')

  ZONE_COUNT=$(echo "$ZONE_CHECK" | jq -r '.result_info.count // 0')

  if [[ "$ZONE_COUNT" -gt 0 ]]; then
    ZONE_STATUS=$(echo "$ZONE_CHECK" | jq -r '.result[0].status // "unknown"')
    check_pass "Domain $DOMAIN found in Cloudflare (Status: $ZONE_STATUS)"

    if [[ "$ZONE_STATUS" != "active" ]]; then
      check_warn "Domain is not active - DNS may not work properly"
    fi
  else
    check_fail "Domain $DOMAIN not found in Cloudflare account"
    info "Add your domain to Cloudflare first: https://dash.cloudflare.com"
  fi
else
  check_warn "Skipping domain check (missing configuration)"
fi

echo ""

# 6. Check optional features
echo "6. Checking optional features..."

if [[ -n "$GITHUB_OAUTH_CLIENT_ID" && -n "$GITHUB_OAUTH_CLIENT_SECRET" ]]; then
  check_pass "GitHub OAuth configured"
else
  check_warn "GitHub OAuth not configured (auth will be disabled or use other method)"
  echo "         See docs/GITHUB_OAUTH_SETUP.md for setup instructions"
fi

if [[ -n "$TURNSTILE_SITE_KEY" && -n "$TURNSTILE_SECRET_KEY" ]]; then
  check_pass "Turnstile bot protection configured"
else
  check_warn "Turnstile not configured (no bot protection)"
  echo "         See docs/TURNSTILE_SETUP.md for setup instructions"
fi

if [[ "$ENABLE_QUEUES" == "true" ]]; then
  check_warn "Queues enabled - requires Workers Paid plan (\$5/mo)"
else
  check_pass "Queues disabled (free plan compatible)"
fi

echo ""

# 7. Check for common issues
echo "7. Checking for common issues..."

# Check if .terraform exists (already initialized)
if [[ -d "$TERRAFORM_DIR/.terraform" ]]; then
  check_pass "Terraform already initialized"
else
  check_warn "Terraform not initialized - run 'cd terraform && terraform init' first"
fi

# Check for sensitive files that shouldn't be committed
if [[ -f "$TERRAFORM_DIR/terraform.tfstate" ]]; then
  check_warn "Local state file exists - consider using remote backend for production"
fi

# Check gitignore
if [[ -f "$ROOT_DIR/.gitignore" ]]; then
  if grep -q "terraform.tfvars" "$ROOT_DIR/.gitignore" 2>/dev/null; then
    check_pass "terraform.tfvars is gitignored"
  else
    check_warn "terraform.tfvars should be in .gitignore"
  fi

  if grep -q "terraform.tfstate" "$ROOT_DIR/.gitignore" 2>/dev/null; then
    check_pass "terraform.tfstate is gitignored"
  else
    check_fail "terraform.tfstate should be in .gitignore (contains secrets!)"
  fi
else
  check_warn ".gitignore not found"
fi

echo ""
echo "===================================="

# Summary
if [[ $ERRORS -gt 0 ]]; then
  printf "${RED}Pre-flight check failed with %d error(s)${NC}\n" "$ERRORS"
  echo "Fix the errors above before running terraform apply"
  exit 1
elif [[ $WARNINGS -gt 0 ]]; then
  printf "${YELLOW}Pre-flight check passed with %d warning(s)${NC}\n" "$WARNINGS"
  echo "Review warnings above, then proceed with:"
  echo "  cd terraform"
  echo "  terraform init"
  echo "  terraform plan"
  echo "  terraform apply"
  exit 0
else
  printf "${GREEN}All checks passed!${NC}\n"
  echo "Ready to deploy:"
  echo "  cd terraform"
  echo "  terraform init"
  echo "  terraform plan"
  echo "  terraform apply"
  exit 0
fi
