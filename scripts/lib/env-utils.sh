#!/usr/bin/env bash
# Environment validation and normalization utilities

normalize_env() {
  local env="$1"
  case "$env" in
    prod|production) echo "production" ;;
    staging) echo "staging" ;;
    dev|development) echo "dev" ;;
    local) echo "local" ;;
    *)
      echo "Error: Invalid environment '$env'" >&2
      echo "Use: production, staging, dev, or local" >&2
      return 1
      ;;
  esac
}

get_wrangler_config_path() {
  local env="$1"
  local root_dir="$2"

  case "$env" in
    prod|production)
      echo "$root_dir/packages/api/wrangler.production.toml"
      ;;
    staging)
      echo "$root_dir/packages/api/wrangler.staging.toml"
      ;;
    dev|development)
      echo "$root_dir/packages/api/wrangler.dev.toml"
      ;;
  esac
}

get_worker_name() {
  local env="$1"
  local project_name="${2:-pixflare}"

  case "$env" in
    prod|production) echo "${project_name}-api-production" ;;
    staging) echo "${project_name}-api-staging" ;;
    dev|development) echo "${project_name}-api-dev" ;;
  esac
}
