#!/usr/bin/env bash
# env-to-tfvars.sh - Convert .env to terraform.tfvars
# Usage: ./scripts/env-to-tfvars.sh [env_file] [output_file]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
source "$SCRIPT_DIR/lib/string-utils.sh"
source "$SCRIPT_DIR/lib/check-utils.sh"

ENV_FILE="${1:-$ROOT_DIR/.env}"
OUTPUT_FILE="${2:-$ROOT_DIR/terraform/terraform.tfvars}"

[[ ! -f "$ENV_FILE" ]] && { echo "Error: $ENV_FILE not found" >&2; exit 1; }
[[ ! -d "$(dirname "$OUTPUT_FILE")" ]] && { echo "Error: Output directory does not exist" >&2; exit 1; }

readonly PLACEHOLDER_API_TOKEN="your_api_token_here"
readonly PLACEHOLDER_ACCOUNT_ID="your_account_id_here"
readonly PLACEHOLDER_DOMAIN="example.com"

declare -A CONFIG=(
  [CLOUDFLARE_API_TOKEN]=""
  [CLOUDFLARE_ACCOUNT_ID]=""
  [DOMAIN]=""
  [PROJECT_NAME]="pixflare"
  [ENVIRONMENT]="production"
  [SUBDOMAIN_APP]="app"
  [SUBDOMAIN_API]="api"
  [SUBDOMAIN_CDN]="cdn"
  [ENABLE_ACCESS]="true"
  [ENABLE_QUEUES]="true"
  [ENABLE_CUSTOM_DOMAIN]="true"
  [ENABLE_ANALYTICS]="true"
  [ENABLE_AI_CLASSIFICATION]="false"
  [GITHUB_OAUTH_CLIENT_ID]=""
  [GITHUB_OAUTH_CLIENT_SECRET]=""
  [API_HASH_SECRET]=""
  [TURNSTILE_SITE_KEY]=""
  [TURNSTILE_SECRET_KEY]=""
  [ALLOWED_EMAILS]=""
  [ALLOWED_EMAIL_DOMAINS]=""
  [ACCESS_TEAM_DOMAIN]=""
)

set -a
source "$ENV_FILE"
set +a

for key in "${!CONFIG[@]}"; do
  value="${!key:-${CONFIG[$key]}}"
  CONFIG[$key]=$(strip_quotes "$value")
done

missing_vars=()
is_placeholder "${CONFIG[CLOUDFLARE_API_TOKEN]}" "$PLACEHOLDER_API_TOKEN" && missing_vars+=("CLOUDFLARE_API_TOKEN")
is_placeholder "${CONFIG[CLOUDFLARE_ACCOUNT_ID]}" "$PLACEHOLDER_ACCOUNT_ID" && missing_vars+=("CLOUDFLARE_ACCOUNT_ID")
is_placeholder "${CONFIG[DOMAIN]}" "$PLACEHOLDER_DOMAIN" && missing_vars+=("DOMAIN")

if [[ ${#missing_vars[@]} -gt 0 ]]; then
  echo "Error: Required variables not set or using placeholder values:" >&2
  printf "  - %s\n" "${missing_vars[@]}" >&2
  exit 1
fi

{
  cat << EOF
# Auto-generated from $ENV_FILE
# Generated: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
# DO NOT COMMIT - contains secrets

cloudflare_api_token  = "${CONFIG[CLOUDFLARE_API_TOKEN]}"
cloudflare_account_id = "${CONFIG[CLOUDFLARE_ACCOUNT_ID]}"
domain                = "${CONFIG[DOMAIN]}"

project_name = "${CONFIG[PROJECT_NAME]}"
environment  = "${CONFIG[ENVIRONMENT]}"

subdomains = {
  app = "${CONFIG[SUBDOMAIN_APP]}"
  api = "${CONFIG[SUBDOMAIN_API]}"
  cdn = "${CONFIG[SUBDOMAIN_CDN]}"
}

enable_access        = ${CONFIG[ENABLE_ACCESS]}
enable_queues        = ${CONFIG[ENABLE_QUEUES]}
enable_custom_domain = ${CONFIG[ENABLE_CUSTOM_DOMAIN]}
enable_analytics     = ${CONFIG[ENABLE_ANALYTICS]}
enable_vectorize     = ${CONFIG[ENABLE_AI_CLASSIFICATION]}
EOF

  [[ -n "${CONFIG[ACCESS_TEAM_DOMAIN]}" ]] && cat << EOF

access_team_domain = "${CONFIG[ACCESS_TEAM_DOMAIN]}"
EOF

  if [[ -n "${CONFIG[GITHUB_OAUTH_CLIENT_ID]}" && -n "${CONFIG[GITHUB_OAUTH_CLIENT_SECRET]}" ]]; then
    cat << EOF

github_oauth = {
  client_id     = "${CONFIG[GITHUB_OAUTH_CLIENT_ID]}"
  client_secret = "${CONFIG[GITHUB_OAUTH_CLIENT_SECRET]}"
}
EOF
  fi

  [[ -n "${CONFIG[API_HASH_SECRET]}" ]] && cat << EOF

api_hash_secret = "${CONFIG[API_HASH_SECRET]}"
EOF

  if [[ -n "${CONFIG[TURNSTILE_SITE_KEY]}" && -n "${CONFIG[TURNSTILE_SECRET_KEY]}" ]]; then
    cat << EOF

turnstile_site_key   = "${CONFIG[TURNSTILE_SITE_KEY]}"
turnstile_secret_key = "${CONFIG[TURNSTILE_SECRET_KEY]}"
EOF
  fi

  [[ -n "${CONFIG[ALLOWED_EMAILS]}" ]] && cat << EOF

allowed_emails = [$(csv_to_tf_array "${CONFIG[ALLOWED_EMAILS]}")]
EOF

  [[ -n "${CONFIG[ALLOWED_EMAIL_DOMAINS]}" ]] && cat << EOF
allowed_email_domains = [$(csv_to_tf_array "${CONFIG[ALLOWED_EMAIL_DOMAINS]}")]
EOF
} > "$OUTPUT_FILE"

echo "✓ Generated $OUTPUT_FILE from $ENV_FILE"
echo ""
echo "Next steps:"
echo "  cd terraform"
echo "  terraform init"
echo "  terraform plan"
echo "  terraform apply"
