#!/usr/bin/env bash
# Smoke Tests - Post-Deployment Verification
#
# Validates that a deployment is working correctly by testing:
# - Health endpoints
# - Authentication flow
# - API endpoints
# - Frontend accessibility
# - CDN image serving
#
# Usage:
#   ./scripts/smoke-tests.sh [environment]
#
# Examples:
#   ./scripts/smoke-tests.sh production
#   ./scripts/smoke-tests.sh staging
#   ./scripts/smoke-tests.sh dev
#
# Exit codes:
#   0 - All tests passed
#   1 - One or more tests failed

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results tracking
TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0

# Parse environment argument
ENV="${1:-production}"
case "$ENV" in
  prod|production)
    DOMAIN="${DOMAIN:-pixelflare.cc}"
    ;;
  staging)
    DOMAIN="${DOMAIN:-staging.pixelflare.cc}"
    ;;
  dev|development)
    DOMAIN="${DOMAIN:-dev.pixelflare.cc}"
    ;;
  local)
    DOMAIN="localhost:8787"
    ;;
  *)
    echo "${RED}Error: Invalid environment '$ENV'. Use 'production', 'staging', 'dev', or 'local'.${NC}"
    exit 1
    ;;
esac

# Check for required tools
if ! command -v curl &> /dev/null; then
  echo "${RED}Error: curl is required but not installed.${NC}"
  exit 1
fi

if ! command -v jq &> /dev/null; then
  echo "${YELLOW}Warning: jq is not installed. JSON validation will be skipped.${NC}"
  HAS_JQ=false
else
  HAS_JQ=true
fi

echo ""
echo "======================================================================"
echo "  PixelFlare CDN - Smoke Tests"
echo "======================================================================"
echo ""
echo "Environment: $ENV"
echo "Domain:      $DOMAIN"
echo ""

# Test helper function
run_test() {
  local test_name="$1"
  local test_command="$2"
  local expected_status="${3:-200}"

  TESTS_RUN=$((TESTS_RUN + 1))

  printf "  [%2d] %-50s " "$TESTS_RUN" "$test_name"

  # Run the test and capture output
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

# Test API health endpoint (public, no auth required)
test_api_health() {
  local url="https://$DOMAIN/api/health"
  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local body=$(echo "$response" | head -n -1)
  local status=$(echo "$response" | tail -n 1)

  if [[ "$status" == "200" ]]; then
    if $HAS_JQ; then
      echo "$body" | jq -e '.status == "ok"' > /dev/null
      return $?
    fi
    return 0
  fi
  return 1
}

# Test gateway health endpoint
test_gateway_health() {
  local url="https://$DOMAIN/_gateway/health"
  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local body=$(echo "$response" | head -n -1)
  local status=$(echo "$response" | tail -n 1)

  if [[ "$status" == "200" ]]; then
    if $HAS_JQ; then
      echo "$body" | jq -e '.status == "ok"' > /dev/null
      return $?
    fi
    return 0
  fi
  return 1
}

# Test frontend loads
test_frontend() {
  local url="https://$DOMAIN"
  if [[ "$ENV" == "local" ]]; then
    url="http://localhost:5173"
  fi

  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local status=$(echo "$response" | tail -n 1)

  [[ "$status" == "200" ]] || [[ "$status" == "302" ]] || [[ "$status" == "303" ]]
}

# Test API documentation
test_api_docs() {
  local url="https://$DOMAIN/api/v1/docs"
  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local status=$(echo "$response" | tail -n 1)

  [[ "$status" == "200" ]]
}

# Test OpenAPI spec
test_openapi_spec() {
  local url="https://$DOMAIN/api/v1/openapi.json"
  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local body=$(echo "$response" | head -n -1)
  local status=$(echo "$response" | tail -n 1)

  if [[ "$status" == "200" ]]; then
    if $HAS_JQ; then
      echo "$body" | jq -e '.openapi' > /dev/null
      return $?
    fi
    return 0
  fi
  return 1
}

# Test auth check endpoint (should require auth)
test_auth_endpoint() {
  local url="https://$DOMAIN/_auth-check"
  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local status=$(echo "$response" | tail -n 1)

  # Should return 401 (no auth) or 204 (has auth) or 302 (redirect to login)
  [[ "$status" == "401" ]] || [[ "$status" == "204" ]] || [[ "$status" == "302" ]]
}

# Test CORS headers on API
test_cors_headers() {
  local url="https://$DOMAIN/api/v1/health"
  local response
  response=$(curl -s -I "$url" 2>/dev/null | grep -i "access-control-allow")

  [[ -n "$response" ]]
}

# Test CDN endpoint responds (test a non-existent image to verify CDN routing works)
# We don't expect a valid image, just that the CDN path is routed correctly
# A 404 from the CDN is success (means routing works), vs 404 from frontend (routing broken)
test_cdn_endpoint() {
  # Test a CDN path pattern: /{owner}/{album}/{filename}
  # Using a non-existent image should return 404 from API, not from frontend
  local url="https://$DOMAIN/smoke-test/test-album/test-image.jpg"
  local response
  response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
  local body=$(echo "$response" | head -n -1)
  local status=$(echo "$response" | tail -n 1)

  # Either 404 (image not found - CDN routing works) or 200 (image exists - even better!)
  # If we get HTML, that means frontend handled it (routing broken)
  if [[ "$status" == "404" || "$status" == "200" ]]; then
    # Verify it's JSON response (from API), not HTML (from frontend)
    if $HAS_JQ; then
      echo "$body" | jq -e 'type == "object"' > /dev/null 2>&1
      return $?
    else
      # Without jq, just check it starts with { (JSON) not < (HTML)
      [[ "$body" =~ ^\{ ]]
    fi
  else
    return 1
  fi
}

# Run all tests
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

if [[ $TESTS_FAILED -gt 0 ]]; then
  echo -e "  Tests failed: ${RED}$TESTS_FAILED${NC}"
  echo ""
  echo -e "${RED}✗ Smoke tests FAILED${NC}"
  echo ""
  exit 1
else
  echo -e "  Tests failed: 0"
  echo ""
  echo -e "${GREEN}✓ All smoke tests PASSED${NC}"
  echo ""
  exit 0
fi
