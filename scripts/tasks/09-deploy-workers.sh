#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

source "$LIB_DIR/colors.sh"
source "$LIB_DIR/env-utils.sh"

ENV_NAME=$(normalize_env "${1:-production}")

cd "$ROOT_DIR"

API_CONFIG=$(get_wrangler_config_path "$ENV_NAME" "$ROOT_DIR")
if [[ -z "$API_CONFIG" ]] || [[ ! -f "$API_CONFIG" ]]; then
  echo -e "${RED}Error: Wrangler config not found for '$ENV_NAME'${NC}"
  exit 2
fi

# Build metadata reported by GET /v1/status for authenticity
VERSION=$(node -p "require('./package.json').version")

if [[ -n "${GITHUB_SHA:-}" ]]; then
  GIT_COMMIT="$GITHUB_SHA"
else
  GIT_COMMIT=$(git rev-parse HEAD 2>/dev/null || echo "unknown")
  if [[ -n "$(git status --porcelain 2>/dev/null)" ]]; then
    GIT_COMMIT="${GIT_COMMIT}-dirty"
  fi
fi

# Hash the bundle wrangler is about to build
BUNDLE_SHA256="unknown"
BUNDLE_DIR=$(mktemp -d)
trap 'rm -rf "$BUNDLE_DIR"' EXIT

if pnpm --filter @pixflare/api exec wrangler deploy --dry-run --outdir "$BUNDLE_DIR" \
  --config "$API_CONFIG" > /dev/null 2>&1 && [[ -f "$BUNDLE_DIR/index.js" ]]; then
  BUNDLE_SHA256=$(sha256sum "$BUNDLE_DIR/index.js" | cut -d' ' -f1)
else
  echo -e "${YELLOW}⚠ Could not pre-build bundle, deploying without a bundle hash${NC}"
fi

echo "Version:   $VERSION"
echo "Commit:    $GIT_COMMIT"
echo "Bundle:    $BUNDLE_SHA256"

pnpm --filter @pixflare/api exec wrangler deploy --config "$API_CONFIG" \
  --var "VERSION:$VERSION" \
  --var "GIT_COMMIT:$GIT_COMMIT" \
  --var "BUNDLE_SHA256:$BUNDLE_SHA256"

if [[ "$ENV_NAME" == "production" ]]; then
  if pnpm --filter @pixflare/gateway run deploy; then
    echo -e "${GREEN}✓ Gateway worker deployed${NC}"
  else
    echo -e "${YELLOW}⚠ Gateway deployment failed (non-critical)${NC}"
  fi
fi
