#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

# Load environment variables from .env for Vite to access during build
[[ -f "$ROOT_DIR/.env" ]] && set -a && source "$ROOT_DIR/.env" && set +a
[[ -n "${DOMAIN:-}" ]] && export VITE_DOMAIN="$DOMAIN"

cd "$ROOT_DIR"
pnpm --filter @pixflare/frontend run deploy
