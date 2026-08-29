#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_DIR="$(dirname "$SCRIPT_DIR")/lib"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

source "$LIB_DIR/colors.sh"
source "$LIB_DIR/http-utils.sh"
source "$LIB_DIR/env-utils.sh"
source "$LIB_DIR/config-utils.sh"

TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0

ENV=$(normalize_env "${1:-production}") || exit 1

load_env_file ".env" "$ROOT_DIR" 2>/dev/null || true

DOMAIN="${DOMAIN:-pixflare.cc}"
[[ "$ENV" == "local" ]] && DOMAIN="localhost:8787"

command -v curl &> /dev/null || { echo -e "${RED}Error: curl required${NC}"; exit 1; }
HAS_JQ=$(command -v jq &> /dev/null && echo "true" || echo "false")
[[ "$HAS_JQ" == "false" ]] && echo -e "${YELLOW}Warning: jq not installed, JSON validation skipped${NC}"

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
  local response status
  response=$(http_get "https://$DOMAIN/api/health")
  status=$(get_status "$response")
  [[ "$status" == "200" ]] && json_check "$(get_body "$response")" '.status == "ok"' "$HAS_JQ"
}

test_gateway_health() {
  local response status
  response=$(http_get "https://$DOMAIN/_gateway/health")
  status=$(get_status "$response")
  [[ "$status" == "200" ]] && json_check "$(get_body "$response")" '.status == "ok"' "$HAS_JQ"
}

test_frontend() {
  local url="https://$DOMAIN"
  [[ "$ENV" == "local" ]] && url="http://localhost:5173"
  local status
  status=$(get_status "$(http_get "$url")")
  [[ "$status" == "200" || "$status" == "302" || "$status" == "303" ]]
}

test_api_docs() {
  local status
  status=$(get_status "$(http_get "https://$DOMAIN/api/v1/docs")")
  [[ "$status" == "200" ]]
}

test_openapi_spec() {
  local response status
  response=$(http_get "https://$DOMAIN/api/v1/openapi.json")
  status=$(get_status "$response")
  [[ "$status" == "200" ]] && json_check "$(get_body "$response")" '.openapi' "$HAS_JQ"
}

test_auth_endpoint() {
  local status
  status=$(get_status "$(http_get "https://$DOMAIN/_auth-check")")
  [[ "$status" == "401" || "$status" == "204" || "$status" == "302" ]]
}

test_cors_headers() {
  local response
  response=$(curl -s -I "https://$DOMAIN/api/v1/health" 2>/dev/null | grep -i "access-control-allow")
  [[ -n "$response" ]]
}

test_cdn_endpoint() {
  local response body status
  response=$(http_get "https://$DOMAIN/smoke-test/test-album/test-image.jpg")
  body=$(get_body "$response")
  status=$(get_status "$response")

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

test_public_api() {
  # Test public API with a non-existent user (should return 404, not 500)
  local response status
  response=$(http_get "https://$DOMAIN/api/v1/public/users/smoke-test-user")
  status=$(get_status "$response")
  [[ "$status" == "404" || "$status" == "200" ]]
}

test_database_connectivity() {
  # Test that API can query database (audit log status endpoint doesn't require auth)
  local response status
  response=$(http_get "https://$DOMAIN/api/v1/audit-logs/status")
  status=$(get_status "$response")
  [[ "$status" == "200" || "$status" == "401" || "$status" == "503" ]]
}

test_security_headers() {
  local response
  response=$(curl -s -I "https://$DOMAIN/api/v1/health" 2>/dev/null | grep -i "x-frame-options")
  [[ -n "$response" ]]
}

test_rate_limiting_headers() {
  local response
  response=$(curl -s -I "https://$DOMAIN/api/v1/health" 2>/dev/null)
  echo "$response" | grep -qi "cache-control"
}

test_docs_site() {
  local url="https://$DOMAIN/docs"
  [[ "$ENV" == "local" ]] && return 0  # Skip for local
  local status
  status=$(get_status "$(http_get "$url")")
  [[ "$status" == "200" || "$status" == "302" ]]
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
run_test "Public API accessible" "test_public_api"
run_test "Database connectivity" "test_database_connectivity"
run_test "Security headers set" "test_security_headers"
run_test "Cache headers present" "test_rate_limiting_headers"
run_test "Docs site accessible" "test_docs_site"

echo ""
echo -e "Tests run: ${BLUE}$TESTS_RUN${NC} | Passed: ${GREEN}$TESTS_PASSED${NC} | Failed: ${RED}$TESTS_FAILED${NC}"
echo ""

[[ $TESTS_FAILED -gt 0 ]] && exit 1 || exit 0
