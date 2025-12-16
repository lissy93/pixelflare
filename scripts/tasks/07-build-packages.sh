#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

cd "$ROOT_DIR"

[[ -f "$ROOT_DIR/.env" ]] && set -a && source "$ROOT_DIR/.env" || echo "No .env present" && set +a

pnpm build
