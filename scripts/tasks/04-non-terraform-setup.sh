#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

source "$LIB_DIR/colors.sh"

# Load environment variables from .env
[[ -f "$ROOT_DIR/.env" ]] && set -a && source "$ROOT_DIR/.env" && set +a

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

echo ""
echo -e "${BLUE}Checking Logpush configuration for production logging...${NC}"

# Check if Logpush is explicitly enabled
if [[ "${ENABLE_LOGPUSH:-false}" != "true" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Logpush disabled (set ENABLE_LOGPUSH=true to enable)"
  echo -e "${BLUE}Info:${NC}  Logpush sends logs to R2 for long-term storage (requires Workers Paid plan)"
elif [[ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]] || [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  echo -e "${YELLOW}⊙ SKIP${NC}  Logpush requires CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN"
else
  WORKER_NAME=$(terraform output -raw worker_script_name 2>/dev/null || echo "")
  R2_BUCKET_MAIN=$(terraform output -raw r2_bucket_name 2>/dev/null || echo "")

  if [[ -z "$WORKER_NAME" ]] || [[ -z "$R2_BUCKET_MAIN" ]]; then
    echo -e "${YELLOW}⊙ SKIP${NC}  Cannot determine worker name or R2 bucket from Terraform outputs"
  else
    # Use separate logs bucket to avoid conflicts with app data
    R2_BUCKET="${LOGPUSH_R2_BUCKET:-${R2_BUCKET_MAIN}-logs}"

    echo -e "${BLUE}Worker: $WORKER_NAME${NC}"
    echo -e "${BLUE}Logs Bucket: $R2_BUCKET${NC}"

    # Check if Logpush job already exists (idempotent check)
    EXISTING_JOB=$(curl -s -X GET \
      "https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/logpush/jobs" \
      -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
      -H "Content-Type: application/json" \
      2>/dev/null | jq -r ".result[] | select(.dataset == \"workers_trace_events\" and .name == \"${WORKER_NAME}-logs\") | .id" 2>/dev/null || echo "")

    if [[ -n "$EXISTING_JOB" ]]; then
      echo -e "${GREEN}✓ EXISTS${NC}  Logpush job already configured (ID: $EXISTING_JOB)"

      # Verify it's enabled
      JOB_ENABLED=$(curl -s -X GET \
        "https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/logpush/jobs/${EXISTING_JOB}" \
        -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
        2>/dev/null | jq -r '.result.enabled' 2>/dev/null || echo "false")

      if [[ "$JOB_ENABLED" == "true" ]]; then
        echo -e "${GREEN}✓ ACTIVE${NC}   Logpush job is enabled and running"
      else
        echo -e "${YELLOW}⚠ WARNING${NC}  Logpush job exists but is disabled"
      fi
    else
      echo -e "${BLUE}⚙ CREATE${NC}  Setting up Logpush to R2..."
      echo ""
      echo -e "${YELLOW}Note:${NC} Logpush requires Workers Paid plan (\$5/month)"
      echo -e "${YELLOW}Note:${NC} Logpush costs \$0.05 per million log entries"
      echo ""

      # Check if R2 API tokens are provided
      if [[ -z "${R2_ACCESS_KEY_ID:-}" ]] || [[ -z "${R2_SECRET_ACCESS_KEY:-}" ]]; then
        echo -e "${YELLOW}⊙ SKIP${NC}    R2 API tokens not found in environment"
        echo ""
        echo "To enable Logpush, create R2 API tokens and add them to your .env:"
        echo ""
        echo "  1. Go to: https://dash.cloudflare.com/${CLOUDFLARE_ACCOUNT_ID}/r2/api-tokens"
        echo "  2. Click 'Create API Token'"
        echo "  3. Set permissions to 'Admin Read & Write'"
        echo "  4. Click 'Create API Token'"
        echo "  5. Copy the Access Key ID and Secret Access Key"
        echo "  6. Add to your .env file:"
        echo ""
        echo "     R2_ACCESS_KEY_ID=\"your-access-key-id\""
        echo "     R2_SECRET_ACCESS_KEY=\"your-secret-access-key\""
        echo ""
        echo "  7. Re-run: make non-terraform-setup"
        echo ""
        exit 0
      else
        echo -e "${GREEN}✓ FOUND${NC}   Using R2 API tokens from environment"
      fi

      # Check if R2 bucket exists, create if needed
      echo -e "${BLUE}Checking if R2 bucket exists...${NC}"
      if npx wrangler r2 bucket list 2>/dev/null | grep -q "name:[[:space:]]*${R2_BUCKET}$"; then
        echo -e "${GREEN}✓ EXISTS${NC}  R2 bucket '${R2_BUCKET}' already exists"
      else
        echo -e "${YELLOW}⚙ CREATE${NC}  Creating R2 bucket '${R2_BUCKET}'..."
        if npx wrangler r2 bucket create "${R2_BUCKET}" 2>&1 | grep -q "already exists"; then
          echo -e "${GREEN}✓ EXISTS${NC}  R2 bucket '${R2_BUCKET}' already exists"
        elif npx wrangler r2 bucket list 2>/dev/null | grep -q "name:[[:space:]]*${R2_BUCKET}$"; then
          echo -e "${GREEN}✓ SUCCESS${NC}  R2 bucket created successfully"
        else
          echo -e "${YELLOW}⚠ WARNING${NC}  Failed to create R2 bucket"
          echo "  Please create it manually with: npx wrangler r2 bucket create ${R2_BUCKET}"
          echo "  Skipping Logpush setup for now..."
          exit 0
        fi
      fi

      # Create Logpush job
      LOG_PATH_PREFIX="${LOGPUSH_PATH_PREFIX:-logs/workers}"

      # Build filter JSON object first, then stringify it
      FILTER_JSON=$(jq -n \
        --arg worker "${WORKER_NAME}" \
        '{
          where: {
            and: [
              {
                key: "ScriptName",
                operator: "eq",
                value: $worker
              }
            ]
          }
        }')

      # Build JSON payload with R2 credentials
      LOGPUSH_PAYLOAD=$(jq -n \
        --arg name "${WORKER_NAME}-logs" \
        --arg bucket "${R2_BUCKET}" \
        --arg prefix "${LOG_PATH_PREFIX}" \
        --arg account "${CLOUDFLARE_ACCOUNT_ID}" \
        --arg access_key "${R2_ACCESS_KEY_ID}" \
        --arg secret_key "${R2_SECRET_ACCESS_KEY}" \
        --argjson filter "$FILTER_JSON" \
        '{
          name: $name,
          dataset: "workers_trace_events",
          destination_conf: ("r2://" + $bucket + "/" + $prefix + "/{DATE}?account-id=" + $account + "&access-key-id=" + $access_key + "&secret-access-key=" + $secret_key),
          logpull_options: "fields=EventTimestampMs,EventType,Outcome,ScriptName,Logs,Exceptions&timestamps=rfc3339",
          enabled: true,
          frequency: "low",
          filter: ($filter | tostring)
        }')

      RESPONSE=$(curl -s -X POST \
        "https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/logpush/jobs" \
        -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "$LOGPUSH_PAYLOAD" 2>/dev/null)

      SUCCESS=$(echo "$RESPONSE" | jq -r '.success' 2>/dev/null || echo "false")

      if [[ "$SUCCESS" == "true" ]]; then
        JOB_ID=$(echo "$RESPONSE" | jq -r '.result.id' 2>/dev/null)
        echo -e "${GREEN}✓ SUCCESS${NC}  Logpush job created (ID: $JOB_ID)"
        echo ""
        echo "Logs will be pushed to:"
        echo "  ${R2_BUCKET}/${LOG_PATH_PREFIX}/YYYY/MM/DD/"
      else
        ERROR_MSG=$(echo "$RESPONSE" | jq -r '.errors[0].message' 2>/dev/null || echo "Unknown error")
        echo -e "${YELLOW}⚠ WARNING${NC}  Failed to create Logpush job: $ERROR_MSG"
        echo ""
        echo "This is likely because:"
        echo "  - You're on Workers Free plan (Logpush requires Paid plan)"
        echo "  - API token lacks Logs Edit permission"
        echo "  - R2 bucket permissions issue"
      fi
    fi
  fi
fi
