#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

source "$LIB_DIR/colors.sh"
source "$LIB_DIR/env-utils.sh"
source "$LIB_DIR/string-utils.sh"
source "$LIB_DIR/config-utils.sh"

ENV_NAME=$(normalize_env "${1:-production}")
MODE="${2:-terraform}"

WRANGLER_CONFIG=$(get_wrangler_config_path "$ENV_NAME" "$ROOT_DIR")
WORKER_NAME=$(get_worker_name "$ENV_NAME")

declare -A REQUIRED_SECRETS=(
  ["API_HASH_SECRET"]="Secret key for hashing API tokens and sensitive data"
  ["UPLOAD_TOKEN_SECRET"]="Secret key for HMAC signing of upload tokens"
  ["TURNSTILE_SECRET_KEY"]="Cloudflare Turnstile secret key for bot protection"
)

declare -A OPTIONAL_SECRETS=(
  ["GITHUB_OAUTH_CLIENT_SECRET"]="GitHub OAuth application client secret"
  ["GOOGLE_OAUTH_CLIENT_SECRET"]="Google OAuth application client secret"
  ["AUTH_SECRET"]="Better Auth secret key"
  ["BACKUP_ENCRYPTION_KEY"]="AES-256 encryption key for S3 backup credentials"
  ["ENCRYPTION_ROOT_KEY"]="Root encryption key for wrapping TMKs"
)

if ! command -v wrangler &> /dev/null; then
  echo -e "${RED}Error: wrangler is required but not installed.${NC}"
  exit 2
fi

load_env_file || true

CLOUDFLARE_API_TOKEN=$(strip_quotes "${CLOUDFLARE_API_TOKEN:-}")
CLOUDFLARE_ACCOUNT_ID=$(strip_quotes "${CLOUDFLARE_ACCOUNT_ID:-}")

if [[ -z "$CLOUDFLARE_API_TOKEN" ]] || [[ -z "$CLOUDFLARE_ACCOUNT_ID" ]]; then
  if ! wrangler whoami &> /dev/null; then
    echo -e "${RED}Error: Not authenticated with Cloudflare${NC}"
    echo "Run: wrangler login"
    exit 2
  fi
else
  export CLOUDFLARE_API_TOKEN
  export CLOUDFLARE_ACCOUNT_ID
fi

[[ ! -f "$WRANGLER_CONFIG" ]] && { echo -e "${RED}Error: Wrangler config not found: $WRANGLER_CONFIG${NC}"; exit 2; }

read_from_terraform() {
  local secret_name="$1"
  local value=""

  if [[ -d "$TERRAFORM_DIR" ]]; then
    cd "$TERRAFORM_DIR"
    case "$secret_name" in
      API_HASH_SECRET) value=$(terraform output -raw api_hash_secret 2>/dev/null || echo "") ;;
      UPLOAD_TOKEN_SECRET) value=$(terraform output -raw upload_token_secret 2>/dev/null || terraform output -raw api_hash_secret 2>/dev/null || echo "") ;;
      TURNSTILE_SECRET_KEY) value=$(terraform output -raw turnstile_secret_key 2>/dev/null || echo "") ;;
      GITHUB_OAUTH_CLIENT_SECRET) value=$(terraform output -raw github_oauth_client_secret 2>/dev/null || echo "") ;;
      GOOGLE_OAUTH_CLIENT_SECRET) value=$(terraform output -raw google_oauth_client_secret 2>/dev/null || echo "") ;;
      BACKUP_ENCRYPTION_KEY) value=$(terraform output -raw backup_encryption_key 2>/dev/null || echo "") ;;
      ENCRYPTION_ROOT_KEY) value=$(terraform output -raw encryption_root_key 2>/dev/null || echo "") ;;
      AUTH_SECRET) value="" ;; # Not in terraform, must be in .env
    esac
    cd - > /dev/null
  fi

  if [[ -z "$value" ]] && [[ -f "$ROOT_DIR/.env" ]]; then
    local env_value
    env_value=$(grep "^${secret_name}=" "$ROOT_DIR/.env" 2>/dev/null | cut -d'=' -f2- || echo "")
    [[ -n "$env_value" ]] && value=$(strip_quotes "$env_value")
  fi

  echo "$value"
}

set_secret() {
  local secret_name="$1"
  local secret_value="$2"

  [[ -z "$secret_value" ]] && { echo -e "${YELLOW}⊘ SKIP${NC}  $secret_name (no value provided)"; return 0; }

  case "$secret_name" in
    API_HASH_SECRET|ENCRYPTION_ROOT_KEY)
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

  if echo "$secret_value" | wrangler secret put "$secret_name" --config "$WRANGLER_CONFIG" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ SET${NC}   $secret_name"
    return 0
  else
    echo -e "${RED}✗ FAIL${NC}  $secret_name (wrangler secret put failed)"
    return 1
  fi
}

SECRETS_SET=0
SECRETS_FAILED=0
SECRETS_SKIPPED=0

for secret_name in "${!REQUIRED_SECRETS[@]}"; do
  secret_value=$(read_from_terraform "$secret_name")
  if [[ -z "$secret_value" ]]; then
    echo -e "${RED}✗ FAIL${NC}  $secret_name (required but not provided)"
    SECRETS_FAILED=$((SECRETS_FAILED + 1))
  elif set_secret "$secret_name" "$secret_value"; then
    SECRETS_SET=$((SECRETS_SET + 1))
  else
    SECRETS_FAILED=$((SECRETS_FAILED + 1))
  fi
done

for secret_name in "${!OPTIONAL_SECRETS[@]}"; do
  secret_value=$(read_from_terraform "$secret_name")
  if [[ -z "$secret_value" ]]; then
    SECRETS_SKIPPED=$((SECRETS_SKIPPED + 1))
  elif set_secret "$secret_name" "$secret_value"; then
    SECRETS_SET=$((SECRETS_SET + 1))
  else
    SECRETS_FAILED=$((SECRETS_FAILED + 1))
  fi
done

[[ $SECRETS_FAILED -gt 0 ]] && exit 1 || exit 0
