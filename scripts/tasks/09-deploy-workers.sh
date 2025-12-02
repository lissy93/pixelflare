#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

source "$LIB_DIR/colors.sh"
source "$LIB_DIR/env-utils.sh"

ENV_NAME=$(normalize_env "${1:-production}")

cd "$ROOT_DIR"

pnpm --filter @pixflare/api run deploy

if [[ "$ENV_NAME" == "production" ]]; then
  if pnpm --filter @pixflare/gateway run deploy; then
    echo -e "${GREEN}✓ Gateway worker deployed${NC}"
  else
    echo -e "${YELLOW}⚠ Gateway deployment failed (non-critical)${NC}"
  fi
fi
