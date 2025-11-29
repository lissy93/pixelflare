#!/usr/bin/env bash
# Generate wrangler.toml from Terraform outputs
#
# Usage:
#   ./scripts/generate-wrangler-config.sh [environment]
#
# Examples:
#   ./scripts/generate-wrangler-config.sh prod     # Generates wrangler.production.toml
#   ./scripts/generate-wrangler-config.sh dev      # Generates wrangler.dev.toml
#
# Default: production

set -euo pipefail

# Resolve paths relative to project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
TERRAFORM_DIR="$ROOT_DIR/terraform"

# Parse environment argument
ENV_ARG="${1:-prod}"
case "$ENV_ARG" in
  prod|production)
    OUTPUT_FILE="$ROOT_DIR/packages/api/wrangler.production.toml"
    ;;
  dev|development)
    OUTPUT_FILE="$ROOT_DIR/packages/api/wrangler.dev.toml"
    ;;
  *)
    echo "Error: Invalid environment '$ENV_ARG'. Use 'prod' or 'dev'." >&2
    exit 1
    ;;
esac

MAIN_ENTRYPOINT="src/index.ts"
COMPATIBILITY_DATE="2024-11-01"

# Validate required tools
if ! command -v jq &> /dev/null; then
  echo "Error: jq is required but not installed." >&2
  exit 1
fi

if ! command -v terraform &> /dev/null; then
  echo "Error: terraform is required but not installed." >&2
  exit 1
fi

# Change to terraform directory for terraform commands
cd "$TERRAFORM_DIR"

# Check if Terraform has been applied
if ! terraform output -json &>/dev/null; then
  echo "Error: Terraform outputs not available." >&2
  echo "Run 'cd terraform && terraform apply' first." >&2
  exit 1
fi

# Get wrangler_config output
WRANGLER_CONFIG=$(terraform output -json wrangler_config 2>/dev/null || echo "null")
if [[ -z "$WRANGLER_CONFIG" || "$WRANGLER_CONFIG" == "null" ]]; then
  echo "Error: Could not retrieve wrangler_config from Terraform outputs." >&2
  echo "Ensure terraform apply completed successfully." >&2
  exit 1
fi

# Validate JSON structure
if ! echo "$WRANGLER_CONFIG" | jq empty 2>/dev/null; then
  echo "Error: Invalid JSON in wrangler_config output." >&2
  exit 1
fi

# Extract values with validation
extract_value() {
  local key="$1"
  local value
  value=$(echo "$WRANGLER_CONFIG" | jq -r ".$key // empty")
  if [[ -z "$value" ]]; then
    echo "Error: Missing required field '$key' in Terraform output." >&2
    exit 1
  fi
  echo "$value"
}

NAME=$(extract_value "name")
D1_DATABASE_ID=$(extract_value "d1_database_id")
D1_DATABASE_NAME=$(extract_value "d1_database_name")
R2_BUCKET_NAME=$(extract_value "r2_bucket_name")
KV_NAMESPACE_ID=$(extract_value "kv_namespace_id")
CDN_PUBLIC_HOST=$(extract_value "cdn_public_host")
API_HOST=$(extract_value "api_host")
APP_HOST=$(extract_value "app_host")

# Optional values (may be null)
QUEUE_NAME=$(echo "$WRANGLER_CONFIG" | jq -r '.queue_name // empty')
VECTORIZE_INDEX_NAME=$(echo "$WRANGLER_CONFIG" | jq -r '.vectorize_index_name // empty')
CF_ACCESS_AUD=$(echo "$WRANGLER_CONFIG" | jq -r '.cf_access_aud // empty')
CF_ACCESS_CERTS_URL=$(echo "$WRANGLER_CONFIG" | jq -r '.cf_access_certs_url // empty')
R2_CUSTOM_DOMAIN=$(echo "$WRANGLER_CONFIG" | jq -r '.r2_custom_domain // empty')
ENABLE_ANALYTICS=$(echo "$WRANGLER_CONFIG" | jq -r '.enable_analytics // "false"')
ANALYTICS_DATASET_NAME=$(echo "$WRANGLER_CONFIG" | jq -r '.analytics_dataset_name // empty')
ANALYTICS_REALTIME_ENABLED=$(echo "$WRANGLER_CONFIG" | jq -r '.analytics_realtime_enabled // "true"')
ANALYTICS_BATCH_ENABLED=$(echo "$WRANGLER_CONFIG" | jq -r '.analytics_batch_enabled // "true"')
ANALYTICS_CRON=$(echo "$WRANGLER_CONFIG" | jq -r '.analytics_aggregation_cron // "0 2 * * *"')
CLEANUP_CRON=$(echo "$WRANGLER_CONFIG" | jq -r '.cleanup_cron // "0 1 * * *"')
ANALYTICS_RETENTION_DAYS=$(echo "$WRANGLER_CONFIG" | jq -r '.analytics_retention_days // "90"')
SOFT_DELETE_RETENTION_DAYS=$(echo "$WRANGLER_CONFIG" | jq -r '.soft_delete_retention_days // "30"')

# Determine environment from worker name (e.g., pixflare-production-api → production)
# Pattern: {project}-{environment}-{suffix}
if [[ "$NAME" =~ ^[^-]+-([^-]+)-[^-]+$ ]]; then
  ENVIRONMENT="${BASH_REMATCH[1]}"
else
  ENVIRONMENT="production"
fi

# Generate wrangler.toml
{
  cat << EOF
# Auto-generated from Terraform outputs
# Generated at: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
# DO NOT EDIT MANUALLY - regenerate with: ./scripts/generate-wrangler-config.sh
# DO NOT COMMIT THIS FILE - it contains resource IDs

name = "$NAME"
main = "$MAIN_ENTRYPOINT"
compatibility_date = "$COMPATIBILITY_DATE"

# D1 Database
[[d1_databases]]
binding = "DB"
database_name = "$D1_DATABASE_NAME"
database_id = "$D1_DATABASE_ID"
migrations_dir = "../../packages/database/migrations"

# R2 Bucket
[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "$R2_BUCKET_NAME"

# KV Namespace
[[kv_namespaces]]
binding = "KV_CACHE"
id = "$KV_NAMESPACE_ID"
EOF

  # Add queue if configured
  if [[ -n "$QUEUE_NAME" ]]; then
    cat << EOF

# Queue for variant generation
[[queues.producers]]
binding = "VARIANT_QUEUE"
queue = "$QUEUE_NAME"

[[queues.consumers]]
queue = "$QUEUE_NAME"
max_batch_size = 10
max_batch_timeout = 30
max_retries = 3
EOF
  fi

  # Add Analytics Engine if enabled
  if [[ "$ENABLE_ANALYTICS" == "true" && -n "$ANALYTICS_DATASET_NAME" ]]; then
    cat << EOF

# Analytics Engine for CDN metrics
[[analytics_engine_datasets]]
binding = "ANALYTICS"
dataset = "$ANALYTICS_DATASET_NAME"
EOF
  fi

  # Add AI binding if Vectorize is enabled (AI is always available, binding is standard)
  if [[ -n "$VECTORIZE_INDEX_NAME" ]]; then
    cat << EOF

# Workers AI for image classification
[ai]
binding = "AI"

# Vectorize for AI embeddings and semantic search
[[vectorize]]
binding = "VECTORIZE"
index_name = "$VECTORIZE_INDEX_NAME"
EOF
  fi

  # Add environment variables
  cat << EOF

# Environment variables
[vars]
CDN_PUBLIC_HOST = "$CDN_PUBLIC_HOST"
API_HOST = "$API_HOST"
APP_HOST = "$APP_HOST"
ENVIRONMENT = "$ENVIRONMENT"
EOF

  # Add Access config if available
  if [[ -n "$CF_ACCESS_AUD" && -n "$CF_ACCESS_CERTS_URL" ]]; then
    cat << EOF
CF_ACCESS_AUD = "$CF_ACCESS_AUD"
CF_ACCESS_CERTS_URL = "$CF_ACCESS_CERTS_URL"
EOF
  fi

  # Add R2 custom domain for image resizing if configured
  if [[ -n "$R2_CUSTOM_DOMAIN" ]]; then
    cat << EOF
R2_CUSTOM_DOMAIN = "$R2_CUSTOM_DOMAIN"
EOF
  fi

  # Add analytics configuration variables
  cat << EOF
ANALYTICS_REALTIME_ENABLED = "$ANALYTICS_REALTIME_ENABLED"
ANALYTICS_BATCH_ENABLED = "$ANALYTICS_BATCH_ENABLED"
ANALYTICS_RETENTION_DAYS = "$ANALYTICS_RETENTION_DAYS"
SOFT_DELETE_RETENTION_DAYS = "$SOFT_DELETE_RETENTION_DAYS"
EOF

  # Add AI configuration if Vectorize is enabled
  if [[ -n "$VECTORIZE_INDEX_NAME" ]]; then
    cat << EOF
ENABLE_AI_CLASSIFICATION = "true"
EOF
  fi

  # Add cron triggers for scheduled jobs
  cat << EOF

# ============================================================================
# Cron Triggers for Scheduled Jobs
# ============================================================================

[triggers]
# Cleanup old deleted images
# Analytics aggregation
crons = ["$CLEANUP_CRON", "$ANALYTICS_CRON"]

# ============================================================================
# Observability - Logging Configuration
# ============================================================================

[observability]
enabled = true

[observability.logs]
enabled = true
invocation_logs = true
# Sample 10% of successful requests, 100% of errors - reduces log volume by ~90%
head_sampling_rate = 0.1
EOF
} > "$OUTPUT_FILE"

echo "✓ Generated $OUTPUT_FILE"
echo ""
echo "Next steps:"
echo "1. Set required secrets:"
echo "   npx wrangler secret put API_HASH_SECRET -c $OUTPUT_FILE"
echo "   npx wrangler secret put UPLOAD_TOKEN_SECRET -c $OUTPUT_FILE"
echo ""
echo "2. Deploy worker:"
echo "   npx wrangler deploy -c $OUTPUT_FILE --env=\"\""
echo ""
echo "3. Deploy Pages (frontend) - uses wrangler.pages.toml:"
echo "   npx wrangler pages deploy -c wrangler.pages.toml"
echo ""
echo "4. Run database migrations:"
echo "   npx wrangler d1 migrations apply $D1_DATABASE_NAME -c $OUTPUT_FILE --remote"
echo ""
echo "Or use the npm scripts:"
echo "   pnpm deploy:prod    # Deploy both worker and pages"
echo "   pnpm deploy:worker  # Deploy only worker"
echo "   pnpm deploy:pages   # Deploy only pages"
