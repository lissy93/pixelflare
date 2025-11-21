#!/usr/bin/env bash
# preflight-check.sh - Pre-flight validation for deployment
# Usage: ./scripts/preflight-check.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
TERRAFORM_DIR="$ROOT_DIR/terraform"

source "$SCRIPT_DIR/lib/colors.sh"
source "$SCRIPT_DIR/lib/check-utils.sh"
source "$SCRIPT_DIR/lib/terraform-utils.sh"

info() { printf "  %s\n" "$1"; }

cat << EOF

🚀 PixelFlare CDN Pre-flight Check
====================================

EOF

echo "1. Checking required tools..."

check_tool "terraform" "https://terraform.io/downloads" "terraform version -json | jq -r '.terraform_version' 2>/dev/null"
check_tool "jq" "" ""
check_tool "curl" "" ""
check_tool "npx" "https://nodejs.org" ""

echo ""
echo "2. Checking environment configuration..."

if [[ -f "$ROOT_DIR/.env" ]]; then
  check_result pass ".env file exists"
  set -a; source "$ROOT_DIR/.env"; set +a
else
  check_result warn ".env file not found - using terraform.tfvars directly"
fi

[[ -f "$TERRAFORM_DIR/terraform.tfvars" ]] && check_result pass "terraform.tfvars exists" || check_result warn "terraform.tfvars not found - run ./scripts/env-to-tfvars.sh first"

echo ""
echo "3. Validating required configuration..."

CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-$(extract_tfvar "cloudflare_api_token" "$TERRAFORM_DIR/terraform.tfvars")}"
CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-$(extract_tfvar "cloudflare_account_id" "$TERRAFORM_DIR/terraform.tfvars")}"
DOMAIN="${DOMAIN:-$(extract_tfvar "domain" "$TERRAFORM_DIR/terraform.tfvars")}"

[[ -n "$CLOUDFLARE_API_TOKEN" && "$CLOUDFLARE_API_TOKEN" != "your_api_token_here" ]] && check_result pass "CLOUDFLARE_API_TOKEN is set" || check_result fail "CLOUDFLARE_API_TOKEN not set or is placeholder"
[[ -n "$CLOUDFLARE_ACCOUNT_ID" && "$CLOUDFLARE_ACCOUNT_ID" != "your_account_id_here" ]] && check_result pass "CLOUDFLARE_ACCOUNT_ID is set" || check_result fail "CLOUDFLARE_ACCOUNT_ID not set or is placeholder"
[[ -n "$DOMAIN" && "$DOMAIN" != "example.com" ]] && check_result pass "DOMAIN is set: $DOMAIN" || check_result fail "DOMAIN not set or is placeholder"

echo ""
echo "4. Validating Cloudflare API token..."

if [[ -n "$CLOUDFLARE_API_TOKEN" && "$CLOUDFLARE_API_TOKEN" != "your_api_token_here" ]]; then
  TOKEN_VERIFY=$(curl -s --max-time 10 -X GET "https://api.cloudflare.com/client/v4/user/tokens/verify" \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    -H "Content-Type: application/json" 2>/dev/null || echo '{"success": false}')

  if echo "$TOKEN_VERIFY" | jq -e '.success == true' &> /dev/null; then
    TOKEN_STATUS=$(echo "$TOKEN_VERIFY" | jq -r '.result.status // "unknown"')
    [[ "$TOKEN_STATUS" == "active" ]] && check_result pass "API token is valid and active" || check_result fail "API token status: $TOKEN_STATUS"
  else
    check_result fail "API token validation failed: $(echo "$TOKEN_VERIFY" | jq -r '.errors[0].message // "Connection failed"')"
  fi
else
  check_result warn "Skipping API token validation (not set)"
fi

echo ""
echo "5. Checking domain configuration..."

if [[ -n "$CLOUDFLARE_API_TOKEN" && -n "$DOMAIN" && "$DOMAIN" != "example.com" ]]; then
  ZONE_CHECK=$(curl -s --max-time 10 -X GET "https://api.cloudflare.com/client/v4/zones?name=$DOMAIN" \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    -H "Content-Type: application/json" 2>/dev/null || echo '{"result_info": {"count": 0}}')

  ZONE_COUNT=$(echo "$ZONE_CHECK" | jq -r '.result_info.count // 0')

  if [[ "$ZONE_COUNT" -gt 0 ]]; then
    ZONE_STATUS=$(echo "$ZONE_CHECK" | jq -r '.result[0].status // "unknown"')
    check_result pass "Domain $DOMAIN found in Cloudflare (Status: $ZONE_STATUS)"
    [[ "$ZONE_STATUS" != "active" ]] && check_result warn "Domain is not active - DNS may not work properly"
  else
    check_result fail "Domain $DOMAIN not found in Cloudflare account"
    info "Add your domain to Cloudflare first: https://dash.cloudflare.com"
  fi
else
  check_result warn "Skipping domain check (missing configuration)"
fi

echo ""
echo "6. Checking optional features..."

GITHUB_OAUTH_CLIENT_ID="${GITHUB_OAUTH_CLIENT_ID:-}"
GITHUB_OAUTH_CLIENT_SECRET="${GITHUB_OAUTH_CLIENT_SECRET:-}"
TURNSTILE_SITE_KEY="${TURNSTILE_SITE_KEY:-}"
TURNSTILE_SECRET_KEY="${TURNSTILE_SECRET_KEY:-}"
ENABLE_QUEUES="${ENABLE_QUEUES:-true}"

if [[ -n "$GITHUB_OAUTH_CLIENT_ID" && -n "$GITHUB_OAUTH_CLIENT_SECRET" ]]; then
  check_result pass "GitHub OAuth configured"
else
  check_result warn "GitHub OAuth not configured (auth will be disabled or use other method)"
  echo "         See docs/GITHUB_OAUTH_SETUP.md for setup instructions"
fi

if [[ -n "$TURNSTILE_SITE_KEY" && -n "$TURNSTILE_SECRET_KEY" ]]; then
  check_result pass "Turnstile bot protection configured"
else
  check_result warn "Turnstile not configured (no bot protection)"
  echo "         See docs/TURNSTILE_SETUP.md for setup instructions"
fi

[[ "$ENABLE_QUEUES" == "true" ]] && check_result warn "Queues enabled - requires Workers Paid plan (\$5/mo)" || check_result pass "Queues disabled (free plan compatible)"

echo ""
echo "7. Checking for common issues..."

[[ -d "$TERRAFORM_DIR/.terraform" ]] && check_result pass "Terraform already initialized" || check_result warn "Terraform not initialized - run 'cd terraform && terraform init' first"
[[ -f "$TERRAFORM_DIR/terraform.tfstate" ]] && check_result warn "Local state file exists - consider using remote backend for production"

if [[ -f "$ROOT_DIR/.gitignore" ]]; then
  grep -q "terraform.tfvars" "$ROOT_DIR/.gitignore" 2>/dev/null && check_result pass "terraform.tfvars is gitignored" || check_result warn "terraform.tfvars should be in .gitignore"
  grep -q "terraform.tfstate" "$ROOT_DIR/.gitignore" 2>/dev/null && check_result pass "terraform.tfstate is gitignored" || check_result fail "terraform.tfstate should be in .gitignore (contains secrets!)"
else
  check_result warn ".gitignore not found"
fi

echo ""
echo "===================================="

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
