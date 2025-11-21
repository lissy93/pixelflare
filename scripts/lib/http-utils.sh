#!/usr/bin/env bash
# HTTP request utilities for smoke tests

http_get() {
  local url="$1"
  curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000"
}

get_body() {
  echo "$1" | head -n -1
}

get_status() {
  echo "$1" | tail -n 1
}

json_check() {
  local json="$1"
  local jq_expression="$2"
  local has_jq="${3:-true}"

  if [[ "$has_jq" == "true" ]]; then
    echo "$json" | jq -e "$jq_expression" > /dev/null 2>&1
    return $?
  fi
  return 0
}
