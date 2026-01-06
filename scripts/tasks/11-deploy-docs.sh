#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

# Colors
YELLOW='\033[0;33m'
GREEN='\033[0;32m'
RESET='\033[0m'

cd "$ROOT_DIR"

# Generate documentation before deploying
echo ""
echo "Generating documentation..."
if node scripts/doc-gen/index.cjs; then
  echo -e "${GREEN}✓ Documentation generated successfully${RESET}"
else
  echo -e "${YELLOW}⚠ Some doc gen scripts failed${RESET}"
fi

echo ""
echo "Deploying documentation site..."
pnpm --filter @pixflare/docs run deploy
