#!/usr/bin/env bash
# Convert .env file to terraform.tfvars
#
# Usage: ./scripts/env-to-tfvars.sh [env_file] [output_file]
# Default: .env → terraform/terraform.tfvars

set -euo pipefail

# Resolve paths relative to project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

ENV_FILE="${1:-$ROOT_DIR/.env}"
OUTPUT_FILE="${2:-$ROOT_DIR/terraform/terraform.tfvars}"

# Validate input file exists
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Error: $ENV_FILE not found" >&2
  echo "Copy .env.example to .env and fill in your values" >&2
  exit 1
fi

# Ensure output directory exists
OUTPUT_DIR="$(dirname "$OUTPUT_FILE")"
if [[ ! -d "$OUTPUT_DIR" ]]; then
  echo "Error: Output directory $OUTPUT_DIR does not exist" >&2
  exit 1
fi

# Initialize variables with defaults to avoid unbound variable errors
CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-}"
CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"
DOMAIN="${DOMAIN:-}"
PROJECT_NAME="${PROJECT_NAME:-pixflare}"
ENVIRONMENT="${ENVIRONMENT:-production}"
SUBDOMAIN_APP="${SUBDOMAIN_APP:-app}"
SUBDOMAIN_API="${SUBDOMAIN_API:-api}"
SUBDOMAIN_CDN="${SUBDOMAIN_CDN:-cdn}"
ENABLE_ACCESS="${ENABLE_ACCESS:-true}"
ENABLE_QUEUES="${ENABLE_QUEUES:-true}"
ENABLE_CUSTOM_DOMAIN="${ENABLE_CUSTOM_DOMAIN:-true}"
GITHUB_OAUTH_CLIENT_ID="${GITHUB_OAUTH_CLIENT_ID:-}"
GITHUB_OAUTH_CLIENT_SECRET="${GITHUB_OAUTH_CLIENT_SECRET:-}"
API_HASH_SECRET="${API_HASH_SECRET:-}"
TURNSTILE_SITE_KEY="${TURNSTILE_SITE_KEY:-}"
TURNSTILE_SECRET_KEY="${TURNSTILE_SECRET_KEY:-}"
ALLOWED_EMAILS="${ALLOWED_EMAILS:-}"
ALLOWED_EMAIL_DOMAINS="${ALLOWED_EMAIL_DOMAINS:-}"

# Source the env file (export all variables)
# shellcheck source=/dev/null
set -a
source "$ENV_FILE"
set +a

# Strip quotes from values (to match behavior of dotenv parsers)
# This allows users to use MY_VAR='value' or MY_VAR="value" in .env
strip_quotes() {
  local value="$1"
  # Remove leading/trailing single or double quotes
  value="${value#\"}"
  value="${value%\"}"
  value="${value#\'}"
  value="${value%\'}"
  echo "$value"
}

# Apply quote stripping to all variables
CLOUDFLARE_API_TOKEN=$(strip_quotes "$CLOUDFLARE_API_TOKEN")
CLOUDFLARE_ACCOUNT_ID=$(strip_quotes "$CLOUDFLARE_ACCOUNT_ID")
DOMAIN=$(strip_quotes "$DOMAIN")
PROJECT_NAME=$(strip_quotes "$PROJECT_NAME")
ENVIRONMENT=$(strip_quotes "$ENVIRONMENT")
SUBDOMAIN_APP=$(strip_quotes "$SUBDOMAIN_APP")
SUBDOMAIN_API=$(strip_quotes "$SUBDOMAIN_API")
SUBDOMAIN_CDN=$(strip_quotes "$SUBDOMAIN_CDN")
ENABLE_ACCESS=$(strip_quotes "$ENABLE_ACCESS")
ENABLE_QUEUES=$(strip_quotes "$ENABLE_QUEUES")
ENABLE_CUSTOM_DOMAIN=$(strip_quotes "$ENABLE_CUSTOM_DOMAIN")
GITHUB_OAUTH_CLIENT_ID=$(strip_quotes "$GITHUB_OAUTH_CLIENT_ID")
GITHUB_OAUTH_CLIENT_SECRET=$(strip_quotes "$GITHUB_OAUTH_CLIENT_SECRET")
API_HASH_SECRET=$(strip_quotes "$API_HASH_SECRET")
TURNSTILE_SITE_KEY=$(strip_quotes "$TURNSTILE_SITE_KEY")
TURNSTILE_SECRET_KEY=$(strip_quotes "$TURNSTILE_SECRET_KEY")
ACCESS_TEAM_DOMAIN=$(strip_quotes "$ACCESS_TEAM_DOMAIN")
ALLOWED_EMAILS=$(strip_quotes "$ALLOWED_EMAILS")
ALLOWED_EMAIL_DOMAINS=$(strip_quotes "$ALLOWED_EMAIL_DOMAINS")

# Validate required variables
missing_vars=()
if [[ -z "$CLOUDFLARE_API_TOKEN" || "$CLOUDFLARE_API_TOKEN" == "your_api_token_here" ]]; then
  missing_vars+=("CLOUDFLARE_API_TOKEN")
fi
if [[ -z "$CLOUDFLARE_ACCOUNT_ID" || "$CLOUDFLARE_ACCOUNT_ID" == "your_account_id_here" ]]; then
  missing_vars+=("CLOUDFLARE_ACCOUNT_ID")
fi
if [[ -z "$DOMAIN" || "$DOMAIN" == "example.com" ]]; then
  missing_vars+=("DOMAIN")
fi

if [[ ${#missing_vars[@]} -gt 0 ]]; then
  echo "Error: Required variables not set or using placeholder values:" >&2
  printf "  - %s\n" "${missing_vars[@]}" >&2
  exit 1
fi

# Generate terraform.tfvars
{
  cat << EOF
# Auto-generated from $ENV_FILE
# Generated at: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
# Regenerate with: ./scripts/env-to-tfvars.sh
# DO NOT COMMIT THIS FILE - it contains secrets

# Required
cloudflare_api_token  = "$CLOUDFLARE_API_TOKEN"
cloudflare_account_id = "$CLOUDFLARE_ACCOUNT_ID"
domain                = "$DOMAIN"

# Project configuration
project_name = "$PROJECT_NAME"
environment  = "$ENVIRONMENT"

subdomains = {
  app = "$SUBDOMAIN_APP"
  api = "$SUBDOMAIN_API"
  cdn = "$SUBDOMAIN_CDN"
}

# Feature flags
enable_access        = $ENABLE_ACCESS
enable_queues        = $ENABLE_QUEUES
enable_custom_domain = $ENABLE_CUSTOM_DOMAIN
EOF

  # Add Access team domain if set
  if [[ -n "$ACCESS_TEAM_DOMAIN" ]]; then
    cat << EOF

# Access Configuration
access_team_domain = "$ACCESS_TEAM_DOMAIN"
EOF
  fi

  # Add GitHub OAuth if configured
  if [[ -n "$GITHUB_OAUTH_CLIENT_ID" && -n "$GITHUB_OAUTH_CLIENT_SECRET" ]]; then
    cat << EOF

# GitHub OAuth
github_oauth = {
  client_id     = "$GITHUB_OAUTH_CLIENT_ID"
  client_secret = "$GITHUB_OAUTH_CLIENT_SECRET"
}
EOF
  fi

  # Add API hash secret if set
  if [[ -n "$API_HASH_SECRET" ]]; then
    cat << EOF

# Security
api_hash_secret = "$API_HASH_SECRET"
EOF
  fi

  # Add Turnstile if configured
  if [[ -n "$TURNSTILE_SITE_KEY" && -n "$TURNSTILE_SECRET_KEY" ]]; then
    cat << EOF

# Turnstile
turnstile_site_key   = "$TURNSTILE_SITE_KEY"
turnstile_secret_key = "$TURNSTILE_SECRET_KEY"
EOF
  fi

  # Add allowed emails if configured
  if [[ -n "$ALLOWED_EMAILS" ]]; then
    # Convert comma-separated to Terraform array format
    # Trim spaces and format as ["email1","email2"]
    IFS=',' read -ra emails_array <<< "$ALLOWED_EMAILS"
    email_list=""
    for email in "${emails_array[@]}"; do
      # Trim whitespace
      email="$(echo -n "$email" | xargs)"
      if [[ -n "$email" ]]; then
        [[ -n "$email_list" ]] && email_list+=", "
        email_list+="\"$email\""
      fi
    done
    cat << EOF

# Access control
allowed_emails = [$email_list]
EOF
  fi

  if [[ -n "$ALLOWED_EMAIL_DOMAINS" ]]; then
    IFS=',' read -ra domains_array <<< "$ALLOWED_EMAIL_DOMAINS"
    domain_list=""
    for domain in "${domains_array[@]}"; do
      domain="$(echo -n "$domain" | xargs)"
      if [[ -n "$domain" ]]; then
        [[ -n "$domain_list" ]] && domain_list+=", "
        domain_list+="\"$domain\""
      fi
    done
    cat << EOF
allowed_email_domains = [$domain_list]
EOF
  fi
} > "$OUTPUT_FILE"

echo "✓ Generated $OUTPUT_FILE from $ENV_FILE"
echo ""
echo "Next steps:"
echo "  cd terraform"
echo "  terraform init"
echo "  terraform plan"
echo "  terraform apply"
