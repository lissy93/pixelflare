#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

source "$LIB_DIR/colors.sh"
source "$LIB_DIR/env-utils.sh"

ENV_NAME=$(normalize_env "${1:-production}")

if [[ "$ENV_NAME" != "production" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  D1 migrations (not applicable for $ENV_NAME)"
  exit 0
fi

cd "$ROOT_DIR"
echo "Y" | pnpm migrate:d1
