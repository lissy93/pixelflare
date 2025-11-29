#!/usr/bin/env bash
# Non-Terraform Commands
#
# Some Cloudflare resources are not yet supported by the Terraform provider
# and require manual setup via Wrangler CLI or Cloudflare API.
#
# This script automates those manual steps in a safe, idempotent way.
#
# Currently handles:
# - Vectorize index creation (for AI image embeddings)
# - R2 custom domain setup (future)
#
# Usage:
#   This gets called as part of the main deploy.sh script,
#   but can also be run on it's own, like
#   ./scripts/non-terraform-commands.sh [environment]
#
# Exit codes:
#   0 - All commands successful or already configured
#   1 - Command failed

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

# Parse arguments
ENV="${1:-production}"

# Check if terraform directory exists
if [[ ! -d "$TERRAFORM_DIR" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Terraform directory not found, skipping non-terraform setup"
  exit 0
fi

# Get Terraform outputs
cd "$TERRAFORM_DIR"

# Check if Terraform state exists
if ! terraform state list &>/dev/null; then
  echo -e "${YELLOW}⊙ SKIP${NC}  No Terraform state found, run 'terraform apply' first"
  exit 0
fi

# ============================================================================
# Vectorize Index Setup
# ============================================================================

echo -e "${BLUE}Checking Vectorize index configuration...${NC}"

# Get vectorize configuration from Terraform outputs
VECTORIZE_ENABLED=$(terraform output -raw vectorize_index_name 2>/dev/null || echo "")

if [[ -z "$VECTORIZE_ENABLED" || "$VECTORIZE_ENABLED" == "null" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Vectorize not enabled (set enable_vectorize=true in terraform.tfvars to enable)"
else
  VECTORIZE_INDEX_NAME="$VECTORIZE_ENABLED"

  echo -e "${BLUE}Vectorize index: $VECTORIZE_INDEX_NAME${NC}"

  # Check if index already exists
  echo "Checking if Vectorize index exists..."

  if npx wrangler vectorize list 2>/dev/null | grep -q "$VECTORIZE_INDEX_NAME"; then
    echo -e "${GREEN}✓ EXISTS${NC}  Vectorize index '$VECTORIZE_INDEX_NAME' already exists"
  else
    echo -e "${YELLOW}⚙ CREATE${NC}  Creating Vectorize index '$VECTORIZE_INDEX_NAME'..."

    # Create the index with default configuration
    # Dimensions: 768 (matches @cf/baai/bge-base-en-v1.5 embeddings)
    # Metric: cosine (for semantic similarity)
    if npx wrangler vectorize create "$VECTORIZE_INDEX_NAME" \
      --dimensions=768 \
      --metric=cosine; then
      echo -e "${GREEN}✓ SUCCESS${NC}  Vectorize index created successfully"
      echo ""
      echo "  Index name:  $VECTORIZE_INDEX_NAME"
      echo "  Dimensions:  768"
      echo "  Metric:      cosine"
      echo ""
      echo -e "${BLUE}Note:${NC} Make sure your wrangler.toml includes:"
      echo "  [[vectorize]]"
      echo "  binding = \"VECTORIZE\""
      echo "  index_name = \"$VECTORIZE_INDEX_NAME\""
      echo ""
    else
      echo -e "${RED}✗ FAILED${NC}  Failed to create Vectorize index"
      echo ""
      echo "You can create it manually with:"
      echo "  npx wrangler vectorize create $VECTORIZE_INDEX_NAME --dimensions=768 --metric=cosine"
      echo ""
      exit 1
    fi
  fi
fi

# ============================================================================
# Analytics Engine Dataset Setup
# ============================================================================

echo ""
echo -e "${BLUE}Checking Analytics Engine configuration...${NC}"

# Get analytics configuration from Terraform outputs
ANALYTICS_ENABLED=$(terraform output -raw enable_analytics 2>/dev/null || echo "false")

if [[ "$ANALYTICS_ENABLED" != "true" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Analytics Engine not enabled (set enable_analytics=true in terraform.tfvars to enable)"
else
  echo -e "${GREEN}✓ ENABLED${NC}  Analytics Engine is enabled"
  echo ""
  echo -e "${BLUE}Note:${NC} Analytics Engine datasets are created automatically by Cloudflare Workers"
  echo "when data is first written. No manual setup required."
fi

# ============================================================================
# R2 Custom Domain Setup (placeholder for future implementation)
# ============================================================================

# Uncomment and implement when R2 custom domain automation is needed
# echo ""
# echo -e "${BLUE}Checking R2 custom domain configuration...${NC}"
# R2_CUSTOM_DOMAIN=$(terraform output -raw r2_custom_domain 2>/dev/null || echo "")
# if [[ -n "$R2_CUSTOM_DOMAIN" && "$R2_CUSTOM_DOMAIN" != "null" ]]; then
#   # Check and configure R2 custom domain
#   # This requires the Cloudflare API as Wrangler doesn't support it yet
#   echo "R2 custom domain setup not yet automated"
# fi

echo ""
echo -e "${GREEN}✓ Non-Terraform setup complete${NC}"
echo ""

exit 0
