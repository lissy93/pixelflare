#!/usr/bin/env bash
# smoke-tests.sh - Post-deployment verification
# Usage: ./scripts/smoke-tests.sh [env]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/colors.sh"
source "$SCRIPT_DIR/lib/http-utils.sh"
source "$SCRIPT_DIR/lib/env-utils.sh"

TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0

ENV=$(normalize_env "${1:-production}") || exit 1
DOMAIN="${DOMAIN:-pixelflare.cc}"
[[ "$ENV" == "local" ]] && DOMAIN="localhost:8787"

command -v curl &> /dev/null || { echo -e "${RED}Error: curl required${NC}"; exit 1; }
HAS_JQ=$(command -v jq &> /dev/null && echo "true" || echo "false")
[[ "$HAS_JQ" == "false" ]] && echo -e "${YELLOW}Warning: jq not installed, JSON validation skipped${NC}"

cat << EOF

======================================================================
  PixelFlare CDN - Smoke Tests
======================================================================

Environment: $ENV
Domain:      $DOMAIN

EOF

run_test() {
  local test_name="$1"
  local test_command="$2"

  TESTS_RUN=$((TESTS_RUN + 1))
  printf "  [%2d] %-50s " "$TESTS_RUN" "$test_name"

  if eval "$test_command" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ PASS${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
    return 0
  else
    echo -e "${RED}✗ FAIL${NC}"
    TESTS_FAILED=$((TESTS_FAILED + 1))
    return 1
  fi
}

test_api_health() {
  local response=$(http_get "https://$DOMAIN/api/health")
  local status=$(get_status "$response")
  [[ "$status" == "200" ]] && json_check "$(get_body "$response")" '.status == "ok"' "$HAS_JQ"
}

test_gateway_health() {
  local response=$(http_get "https://$DOMAIN/_gateway/health")
  local status=$(get_status "$response")
  [[ "$status" == "200" ]] && json_check "$(get_body "$response")" '.status == "ok"' "$HAS_JQ"
}

test_frontend() {
  local url="https://$DOMAIN"
  [[ "$ENV" == "local" ]] && url="http://localhost:5173"
  local status=$(get_status "$(http_get "$url")")
  [[ "$status" == "200" || "$status" == "302" || "$status" == "303" ]]
}

test_api_docs() {
  local status=$(get_status "$(http_get "https://$DOMAIN/api/v1/docs")")
  [[ "$status" == "200" ]]
}

test_openapi_spec() {
  local response=$(http_get "https://$DOMAIN/api/v1/openapi.json")
  local status=$(get_status "$response")
  [[ "$status" == "200" ]] && json_check "$(get_body "$response")" '.openapi' "$HAS_JQ"
}

test_auth_endpoint() {
  local status=$(get_status "$(http_get "https://$DOMAIN/_auth-check")")
  [[ "$status" == "401" || "$status" == "204" || "$status" == "302" ]]
}

test_cors_headers() {
  local response=$(curl -s -I "https://$DOMAIN/api/v1/health" 2>/dev/null | grep -i "access-control-allow")
  [[ -n "$response" ]]
}

test_cdn_endpoint() {
  local response=$(http_get "https://$DOMAIN/smoke-test/test-album/test-image.jpg")
  local body=$(get_body "$response")
  local status=$(get_status "$response")

  if [[ "$status" == "404" || "$status" == "200" ]]; then
    if [[ "$HAS_JQ" == "true" ]]; then
      echo "$body" | jq -e 'type == "object"' > /dev/null 2>&1
    else
      [[ "$body" =~ ^\{ ]]
    fi
  else
    return 1
  fi
}

echo "Running health checks..."
echo ""

run_test "Gateway health endpoint" "test_gateway_health"
run_test "API health endpoint" "test_api_health"
run_test "API documentation" "test_api_docs"
run_test "OpenAPI specification" "test_openapi_spec"
run_test "Frontend accessibility" "test_frontend"
run_test "Auth endpoint responds" "test_auth_endpoint"
run_test "CORS headers present" "test_cors_headers"
run_test "CDN routing works" "test_cdn_endpoint"

echo ""
echo "======================================================================"
echo "  Test Results"
echo "======================================================================"
echo ""
echo "  Tests run:    $TESTS_RUN"
echo -e "  Tests passed: ${GREEN}$TESTS_PASSED${NC}"
if [ $TESTS_FAILED -gt 0 ]; then
  echo -e "  Tests failed: ${RED}$TESTS_FAILED${NC}"
else
  echo "  Tests failed: 0"
fi
echo ""

if [[ $TESTS_FAILED -gt 0 ]]; then
  echo -e "${RED}✗ Smoke tests FAILED${NC}\n"
  exit 1
else
  echo -e "${GREEN}✓ All smoke tests PASSED${NC}\n"
  exit 0
fi
