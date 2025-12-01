#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

source "$LIB_DIR/string-utils.sh"
source "$LIB_DIR/check-utils.sh"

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
  [ENABLE_VECTORIZE]="false"
  [ENABLE_AI_CLASSIFICATION]="false"
  [ENABLE_AI_NSFW_DETECTION]="false"
  [AUDIT_LOG_ENABLED]="true"
  [USAGE_LIMITS_ENABLED]="false"
  [AI_BATCH_SIZE]="5"
  [AI_PROCESSING_TIMEOUT_MS]="30000"
  [AI_IMAGE_DOWNSCALE_WIDTH]="384"
  [AI_MIN_CLASSIFICATION_SCORE]="0.3"
  [AI_MAX_LABELS]="10"
  [ALLOWED_VARIANTS]='["w128","w256","w512","w1024","w1536","w2048","thumb","og-image"]'
  [DEFAULT_VARIANT]="w1024"
  [MAX_UPLOAD_BYTES]="104857600"
  [CLEANUP_CRON]="0 1 * * *"
  [ANALYTICS_AGGREGATION_CRON]="0 2 * * *"
  [BACKUP_SYNC_CRON]="0 3 * * *"
  [ANALYTICS_RETENTION_DAYS]="90"
  [SOFT_DELETE_RETENTION_DAYS]="30"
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

enable_access               = ${CONFIG[ENABLE_ACCESS]}
enable_queues               = ${CONFIG[ENABLE_QUEUES]}
enable_custom_domain        = ${CONFIG[ENABLE_CUSTOM_DOMAIN]}
enable_analytics            = ${CONFIG[ENABLE_ANALYTICS]}
enable_vectorize            = ${CONFIG[ENABLE_VECTORIZE]}
enable_ai_classification    = ${CONFIG[ENABLE_AI_CLASSIFICATION]}
enable_ai_nsfw_detection    = ${CONFIG[ENABLE_AI_NSFW_DETECTION]}
audit_log_enabled           = ${CONFIG[AUDIT_LOG_ENABLED]}
usage_limits_enabled        = ${CONFIG[USAGE_LIMITS_ENABLED]}

ai_batch_size                  = ${CONFIG[AI_BATCH_SIZE]}
ai_processing_timeout_ms       = ${CONFIG[AI_PROCESSING_TIMEOUT_MS]}
ai_image_downscale_width       = ${CONFIG[AI_IMAGE_DOWNSCALE_WIDTH]}
ai_min_classification_score    = ${CONFIG[AI_MIN_CLASSIFICATION_SCORE]}
ai_max_labels                  = ${CONFIG[AI_MAX_LABELS]}

allowed_variants = $(echo "${CONFIG[ALLOWED_VARIANTS]}" | sed 's/"/\\"/g' | sed 's/^/"/; s/$/"/')
default_variant  = "${CONFIG[DEFAULT_VARIANT]}"
max_upload_bytes = ${CONFIG[MAX_UPLOAD_BYTES]}

cleanup_cron                = "${CONFIG[CLEANUP_CRON]}"
analytics_aggregation_cron  = "${CONFIG[ANALYTICS_AGGREGATION_CRON]}"
backup_sync_cron            = "${CONFIG[BACKUP_SYNC_CRON]}"
analytics_retention_days    = ${CONFIG[ANALYTICS_RETENTION_DAYS]}
soft_delete_retention_days  = ${CONFIG[SOFT_DELETE_RETENTION_DAYS]}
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
