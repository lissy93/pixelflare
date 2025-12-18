#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$SCRIPT_DIR/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

source "$LIB_DIR/colors.sh"
source "$LIB_DIR/check-utils.sh"

cd "$ROOT_DIR"

echo ""
echo -e "${CYAN}Pixelflare Local Development Setup${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# 1. Check required tools
echo "1. Checking required tools..."
check_tool "node" "https://nodejs.org"
check_tool "pnpm" "https://pnpm.io/installation"
check_tool "npx" ""

if [[ $ERRORS -gt 0 ]]; then
  echo ""
  echo -e "${RED}Missing required tools. Please install them first.${NC}"
  exit 1
fi
echo ""

# 2. Copy .env.example if .env doesn't exist
echo "2. Setting up environment files..."
if [[ ! -f ".env" ]]; then
  cp .env.example .env
  check_result pass "Created .env from .env.example"
else
  check_result pass ".env already exists"
fi

if [[ ! -f "packages/frontend/.env" ]]; then
  cp packages/frontend/.env.example packages/frontend/.env
  check_result pass "Created packages/frontend/.env"
else
  check_result pass "packages/frontend/.env already exists"
fi
echo ""

# 3. Create .dev.vars for local worker secrets
echo "3. Setting up worker secrets..."
if [[ ! -f ".dev.vars" ]]; then
  cat > .dev.vars << 'EOF'
# Local development secrets
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
API_HASH_SECRET=local-dev-secret-change-in-production
EOF
  check_result pass "Created .dev.vars"
else
  check_result pass ".dev.vars already exists"
fi
echo ""

# 4. Install dependencies
echo "4. Installing dependencies..."
if [[ ! -d "node_modules" ]]; then
  pnpm install
  check_result pass "Dependencies installed"
else
  check_result pass "Dependencies already installed"
fi
echo ""

# 5. Apply database migrations
echo "5. Applying database migrations..."
if npx wrangler d1 migrations apply pixflare-db-local --local --config packages/api/wrangler.dev.toml 2>&1; then
  check_result pass "Migrations applied"
else
  check_result warn "Migrations may have already been applied"
fi
echo ""

# 6. Ensure dev user exists
echo "6. Setting up dev user..."
DEV_USER_EXISTS=$(npx wrangler d1 execute pixflare-db-local --local \
  --config packages/api/wrangler.dev.toml \
  --command "SELECT 1 FROM users WHERE owner = 'dev-user'" 2>&1 || true)

if echo "$DEV_USER_EXISTS" | grep -q '"1": 1'; then
  check_result pass "Dev user already exists"
else
  npx wrangler d1 execute pixflare-db-local --local \
    --config packages/api/wrangler.dev.toml \
    --command "INSERT INTO users (owner, display_name, created_at, updated_at) VALUES ('dev-user', 'Dev User', datetime('now'), datetime('now'));" 2>&1
  check_result pass "Dev user created"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [[ $ERRORS -gt 0 ]]; then
  echo -e "${RED}Setup failed with $ERRORS error(s)${NC}"
  exit 1
fi

echo -e "${GREEN}Local development setup complete!${NC}"
echo ""
echo "Next steps:"
echo "  1. Run: pnpm dev"
echo "  2. Open: http://localhost:5173"
echo ""
