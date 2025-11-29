#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

source "$LIB_DIR/colors.sh"

[[ ! -d "$TERRAFORM_DIR" ]] && { echo -e "${YELLOW}⊙ SKIP${NC}  Terraform directory not found"; exit 0; }

cd "$TERRAFORM_DIR"

if ! terraform state list &>/dev/null; then
  echo -e "${YELLOW}⊙ SKIP${NC}  No Terraform state found, run 'terraform apply' first"
  exit 0
fi

echo -e "${BLUE}Checking Vectorize index configuration...${NC}"

VECTORIZE_ENABLED=$(terraform output -raw vectorize_index_name 2>/dev/null || echo "")

if [[ -z "$VECTORIZE_ENABLED" || "$VECTORIZE_ENABLED" == "null" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Vectorize not enabled (set enable_vectorize=true in terraform.tfvars to enable)"
else
  VECTORIZE_INDEX_NAME="$VECTORIZE_ENABLED"
  echo -e "${BLUE}Vectorize index: $VECTORIZE_INDEX_NAME${NC}"
  echo "Checking if Vectorize index exists..."

  if npx wrangler vectorize list 2>/dev/null | grep -q "$VECTORIZE_INDEX_NAME"; then
    echo -e "${GREEN}✓ EXISTS${NC}  Vectorize index '$VECTORIZE_INDEX_NAME' already exists"
  else
    echo -e "${YELLOW}⚙ CREATE${NC}  Creating Vectorize index '$VECTORIZE_INDEX_NAME'..."
    if npx wrangler vectorize create "$VECTORIZE_INDEX_NAME" --dimensions=768 --metric=cosine; then
      echo -e "${GREEN}✓ SUCCESS${NC}  Vectorize index created successfully"
    else
      echo -e "${YELLOW}⚠ WARNING${NC}  Failed to create Vectorize index (non-critical)"
      echo "  You can create it manually later with:"
      echo "  npx wrangler vectorize create $VECTORIZE_INDEX_NAME --dimensions=768 --metric=cosine"
    fi
  fi
fi

echo ""
echo -e "${BLUE}Checking Analytics Engine configuration...${NC}"

ANALYTICS_ENABLED=$(terraform output -json wrangler_config 2>/dev/null | jq -r '.enable_analytics // "false"')

if [[ "$ANALYTICS_ENABLED" != "true" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Analytics Engine not enabled (set enable_analytics=true in terraform.tfvars to enable)"
else
  echo -e "${GREEN}✓ ENABLED${NC}  Analytics Engine is enabled"
  echo ""
  echo -e "${BLUE}Note:${NC} Analytics Engine datasets are created automatically by Cloudflare Workers when data is first written."
fi
