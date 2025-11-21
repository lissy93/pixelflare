#!/usr/bin/env bash
# Set Secrets - Automated Secret Management
#
# Sets Worker secrets from Terraform outputs or manual input.
# Secrets are set via `wrangler secret put` and validated.
#
# Usage:
#   ./scripts/set-secrets.sh [environment] [options]
#
# Options:
#   --from-terraform    Read secrets from Terraform outputs (default)
#   --interactive       Prompt for each secret value
#   --validate-only     Only validate that secrets are set
#   --secret NAME       Set only a specific secret
#
# Examples:
#   ./scripts/set-secrets.sh production
#   ./scripts/set-secrets.sh staging --interactive
#   ./scripts/set-secrets.sh dev --secret API_HASH_SECRET
#
# Exit codes:
#   0 - All secrets set successfully
#   1 - One or more secrets failed to set
#   2 - Missing prerequisites or invalid arguments

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

# Parse arguments
ENV="${1:-production}"
MODE="terraform"
VALIDATE_ONLY=false
SPECIFIC_SECRET=""

shift || true
while [[ $# -gt 0 ]]; do
  case "$1" in
    --from-terraform)
      MODE="terraform"
      shift
      ;;
    --interactive)
      MODE="interactive"
      shift
      ;;
    --validate-only)
      VALIDATE_ONLY=true
      shift
      ;;
    --secret)
      SPECIFIC_SECRET="$2"
      shift 2
      ;;
    *)
      echo -e "${RED}Error: Unknown option '$1'${NC}"
      exit 2
      ;;
  esac
done

# Determine wrangler config path based on environment
case "$ENV" in
  prod|production)
    WRANGLER_CONFIG="$ROOT_DIR/packages/api/wrangler.production.toml"
    WORKER_NAME="pixflare-api-production"
    ;;
  staging)
    WRANGLER_CONFIG="$ROOT_DIR/packages/api/wrangler.staging.toml"
    WORKER_NAME="pixflare-api-staging"
    ;;
  dev|development)
    WRANGLER_CONFIG="$ROOT_DIR/packages/api/wrangler.dev.toml"
    WORKER_NAME="pixflare-api-dev"
    ;;
  *)
    echo -e "${RED}Error: Invalid environment '$ENV'. Use 'production', 'staging', or 'dev'.${NC}"
    exit 2
    ;;
esac

# Required secrets (all environments)
declare -A REQUIRED_SECRETS=(
  ["API_HASH_SECRET"]="Secret key for hashing API tokens and sensitive data"
  ["UPLOAD_TOKEN_SECRET"]="Secret key for HMAC signing of upload tokens (uses same value as API_HASH_SECRET)"
  ["TURNSTILE_SECRET_KEY"]="Cloudflare Turnstile secret key for bot protection"
)

# Optional secrets (if OAuth is configured)
declare -A OPTIONAL_SECRETS=(
  ["GITHUB_OAUTH_CLIENT_SECRET"]="GitHub OAuth application client secret"
)

echo ""
echo "======================================================================"
echo "  PixelFlare CDN - Secret Management"
echo "======================================================================"
echo ""
echo "Environment: $ENV"
echo "Worker:      $WORKER_NAME"
echo "Mode:        $MODE"
echo ""

# Check for required tools
if ! command -v wrangler &> /dev/null; then
  echo -e "${RED}Error: wrangler is required but not installed.${NC}"
  echo "Install with: npm install -g wrangler"
  exit 2
fi

# Check for authentication
# Wrangler needs either: wrangler login OR CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-}"
CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"

# Try to load from .env if not already set
if [[ -z "$CLOUDFLARE_API_TOKEN" ]] && [[ -f "$ROOT_DIR/.env" ]]; then
  # shellcheck source=/dev/null
  set -a
  source "$ROOT_DIR/.env"
  set +a
  CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-}"
  CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"
fi

# Strip quotes if present
strip_quotes() {
  local value="$1"
  value="${value#\"}"
  value="${value%\"}"
  value="${value#\'}"
  value="${value%\'}"
  echo "$value"
}

CLOUDFLARE_API_TOKEN=$(strip_quotes "$CLOUDFLARE_API_TOKEN")
CLOUDFLARE_ACCOUNT_ID=$(strip_quotes "$CLOUDFLARE_ACCOUNT_ID")

# Verify we have credentials
if [[ -z "$CLOUDFLARE_API_TOKEN" ]] || [[ -z "$CLOUDFLARE_ACCOUNT_ID" ]]; then
  echo -e "${YELLOW}Warning: CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID not set${NC}"
  echo "Checking if you're logged in via 'wrangler login'..."
  if ! wrangler whoami &> /dev/null; then
    echo -e "${RED}Error: Not authenticated with Cloudflare${NC}"
    echo ""
    echo "Please either:"
    echo "  1. Run: wrangler login"
    echo "  2. Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in .env"
    echo ""
    exit 2
  else
    echo -e "${GREEN}✓ Authenticated via wrangler login${NC}"
  fi
else
  echo -e "${GREEN}✓ Using CLOUDFLARE_API_TOKEN from environment${NC}"
  export CLOUDFLARE_API_TOKEN
  export CLOUDFLARE_ACCOUNT_ID
fi

# Validate wrangler config exists
if [[ ! -f "$WRANGLER_CONFIG" ]]; then
  echo -e "${RED}Error: Wrangler config not found: $WRANGLER_CONFIG${NC}"
  echo ""
  if [[ "$ENV" != "dev" ]]; then
    echo "Run this first: ./scripts/generate-wrangler-config.sh $ENV"
  fi
  exit 2
fi

# Function: Read secret from Terraform output (with .env fallback)
read_from_terraform() {
  local secret_name="$1"
  local value=""

  # Try terraform first
  if [[ -d "$TERRAFORM_DIR" ]]; then
    cd "$TERRAFORM_DIR"

    case "$secret_name" in
      API_HASH_SECRET)
        value=$(terraform output -raw api_hash_secret 2>/dev/null || echo "")
        ;;
      UPLOAD_TOKEN_SECRET)
        # UPLOAD_TOKEN_SECRET can use upload_token_secret output OR fall back to api_hash_secret
        value=$(terraform output -raw upload_token_secret 2>/dev/null || terraform output -raw api_hash_secret 2>/dev/null || echo "")
        ;;
      TURNSTILE_SECRET_KEY)
        value=$(terraform output -raw turnstile_secret_key 2>/dev/null || echo "")
        ;;
      GITHUB_OAUTH_CLIENT_SECRET)
        value=$(terraform output -raw github_oauth_client_secret 2>/dev/null || echo "")
        ;;
    esac

    cd - > /dev/null
  fi

  # If terraform didn't have the value, try .env as fallback
  if [[ -z "$value" ]] && [[ -f "$ROOT_DIR/.env" ]]; then
    # Load .env and get the specific variable
    local env_value
    env_value=$(grep "^${secret_name}=" "$ROOT_DIR/.env" 2>/dev/null | cut -d'=' -f2- || echo "")

    if [[ -n "$env_value" ]]; then
      # Strip quotes
      env_value=$(strip_quotes "$env_value")
      value="$env_value"
    fi
  fi

  echo "$value"
}

# Function: Read secret interactively
read_interactive() {
  local secret_name="$1"
  local description="$2"

  echo ""
  echo -e "${BLUE}$secret_name${NC}"
  echo "Description: $description"
  echo -n "Enter value (or press Enter to skip): "
  read -s secret_value
  echo ""

  echo "$secret_value"
}

# Function: Set a secret via wrangler
set_secret() {
  local secret_name="$1"
  local secret_value="$2"

  if [[ -z "$secret_value" ]]; then
    echo -e "${YELLOW}⊘ SKIP${NC}  $secret_name (no value provided)"
    return 0
  fi

  # Validate secret format
  case "$secret_name" in
    API_HASH_SECRET)
      if [[ ${#secret_value} -lt 32 ]]; then
        echo -e "${RED}✗ FAIL${NC}  $secret_name (must be at least 32 characters)"
        return 1
      fi
      ;;
    TURNSTILE_SECRET_KEY)
      if [[ ! "$secret_value" =~ ^[0-9]x[0-9a-zA-Z_-]+$ ]]; then
        echo -e "${YELLOW}⚠ WARN${NC}  $secret_name (format doesn't match expected pattern)"
      fi
      ;;
  esac

  # Set the secret
  if echo "$secret_value" | wrangler secret put "$secret_name" --config "$WRANGLER_CONFIG" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ SET${NC}   $secret_name"
    return 0
  else
    echo -e "${RED}✗ FAIL${NC}  $secret_name (wrangler secret put failed)"
    return 1
  fi
}

# Function: Validate that a secret is set
validate_secret() {
  local secret_name="$1"

  # Unfortunately, wrangler doesn't provide a way to check if a secret is set
  # without actually reading its value (which requires the Worker to be deployed).
  # So we'll just return success for now.
  #
  # In a real implementation, you might:
  # - Keep a local state file of set secrets
  # - Use the Cloudflare API directly
  # - Deploy a test worker that checks for the secret

  echo -e "${BLUE}?${NC}     $secret_name (cannot validate - wrangler limitation)"
  return 0
}

# Main logic
SECRETS_SET=0
SECRETS_FAILED=0
SECRETS_SKIPPED=0

if $VALIDATE_ONLY; then
  echo "Validating secrets..."
  echo ""

  for secret_name in "${!REQUIRED_SECRETS[@]}"; do
    if [[ -n "$SPECIFIC_SECRET" && "$secret_name" != "$SPECIFIC_SECRET" ]]; then
      continue
    fi
    validate_secret "$secret_name"
  done

  for secret_name in "${!OPTIONAL_SECRETS[@]}"; do
    if [[ -n "$SPECIFIC_SECRET" && "$secret_name" != "$SPECIFIC_SECRET" ]]; then
      continue
    fi
    validate_secret "$secret_name"
  done

  echo ""
  echo -e "${YELLOW}Note: Wrangler does not provide secret validation.${NC}"
  echo "Secrets can only be verified by deploying and testing the Worker."
  echo ""
  exit 0
fi

echo "Setting secrets..."
echo ""

# Process required secrets
for secret_name in "${!REQUIRED_SECRETS[@]}"; do
  if [[ -n "$SPECIFIC_SECRET" && "$secret_name" != "$SPECIFIC_SECRET" ]]; then
    continue
  fi

  description="${REQUIRED_SECRETS[$secret_name]}"
  secret_value=""

  if [[ "$MODE" == "terraform" ]]; then
    secret_value=$(read_from_terraform "$secret_name")
  elif [[ "$MODE" == "interactive" ]]; then
    secret_value=$(read_interactive "$secret_name" "$description")
  fi

  if [[ -z "$secret_value" ]]; then
    echo -e "${RED}✗ FAIL${NC}  $secret_name (required but not provided)"
    SECRETS_FAILED=$((SECRETS_FAILED + 1))
  elif set_secret "$secret_name" "$secret_value"; then
    SECRETS_SET=$((SECRETS_SET + 1))
  else
    SECRETS_FAILED=$((SECRETS_FAILED + 1))
  fi
done

# Process optional secrets
for secret_name in "${!OPTIONAL_SECRETS[@]}"; do
  if [[ -n "$SPECIFIC_SECRET" && "$secret_name" != "$SPECIFIC_SECRET" ]]; then
    continue
  fi

  description="${OPTIONAL_SECRETS[$secret_name]}"
  secret_value=""

  if [[ "$MODE" == "terraform" ]]; then
    secret_value=$(read_from_terraform "$secret_name")
  elif [[ "$MODE" == "interactive" ]]; then
    secret_value=$(read_interactive "$secret_name" "$description")
  fi

  if [[ -z "$secret_value" ]]; then
    echo -e "${YELLOW}⊘ SKIP${NC}  $secret_name (optional, not provided)"
    SECRETS_SKIPPED=$((SECRETS_SKIPPED + 1))
  elif set_secret "$secret_name" "$secret_value"; then
    SECRETS_SET=$((SECRETS_SET + 1))
  else
    SECRETS_FAILED=$((SECRETS_FAILED + 1))
  fi
done

echo ""
echo "======================================================================"
echo "  Secret Management Results"
echo "======================================================================"
echo ""
echo -e "  Secrets set:     ${GREEN}$SECRETS_SET${NC}"
echo -e "  Secrets skipped: ${YELLOW}$SECRETS_SKIPPED${NC}"

if [[ $SECRETS_FAILED -gt 0 ]]; then
  echo -e "  Secrets failed:  ${RED}$SECRETS_FAILED${NC}"
  echo ""
  echo -e "${RED}✗ Secret management FAILED${NC}"
  echo ""
  echo "Troubleshooting:"
  echo "  - Ensure you're logged in: wrangler login"
  echo "  - Check CLOUDFLARE_API_TOKEN is set"
  echo "  - Verify wrangler config is correct: $WRANGLER_CONFIG"
  echo ""
  exit 1
else
  echo -e "  Secrets failed:  0"
  echo ""
  echo -e "${GREEN}✓ All secrets set successfully${NC}"
  echo ""

  if [[ $SECRETS_SKIPPED -gt 0 ]]; then
    echo -e "${YELLOW}Note: $SECRETS_SKIPPED optional secret(s) were skipped${NC}"
    echo ""
  fi

  exit 0
fi
