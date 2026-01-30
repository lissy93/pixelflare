#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

# Load environment variables from .env for Vite to access during build
[[ -f "$ROOT_DIR/.env" ]] && set -a && source "$ROOT_DIR/.env" && set +a

# Pass some other env vars to the app...
[[ -n "${DOMAIN:-}" ]] && export VITE_DOMAIN="$DOMAIN"
[[ -n "${DOMAIN:-}" ]] && export VITE_API_URL="https://$DOMAIN/api"
[[ -n "${AUTH_MODE:-}" ]] && export VITE_AUTH_MODE="$AUTH_MODE"

cd "$ROOT_DIR"
pnpm --filter @pixflare/frontend run deploy
