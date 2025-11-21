#!/usr/bin/env bash
# Validation and check utilities

source "$(dirname "${BASH_SOURCE[0]}")/colors.sh"

ERRORS=0
WARNINGS=0

check_result() {
  local status="$1"
  local message="$2"

  case "$status" in
    pass)
      printf "${GREEN}✓${NC} %s\n" "$message"
      ;;
    fail)
      printf "${RED}✗${NC} %s\n" "$message"
      ERRORS=$((ERRORS + 1))
      ;;
    warn)
      printf "${YELLOW}⚠${NC} %s\n" "$message"
      WARNINGS=$((WARNINGS + 1))
      ;;
  esac
}

check_tool() {
  local tool="$1"
  local install_url="${2:-}"
  local get_version="${3:-}"

  if command -v "$tool" &> /dev/null; then
    local version=""
    [[ -n "$get_version" ]] && version="($($get_version 2>/dev/null || echo 'version unavailable'))"
    check_result pass "$tool installed $version"
  else
    local msg="$tool not installed"
    [[ -n "$install_url" ]] && msg+=" - $install_url"
    check_result fail "$msg"
  fi
}

validate_env_var() {
  local var_name="$1"
  local var_value="$2"
  local pattern="${3:-}"

  if [[ -z "$var_value" ]]; then
    echo "Error: $var_name is required" >&2
    return 1
  fi

  if [[ -n "$pattern" ]] && [[ ! "$var_value" =~ $pattern ]]; then
    echo "Error: $var_name has invalid format" >&2
    return 1
  fi
}

is_placeholder() {
  local value="$1"
  local placeholder="$2"
  [[ -z "$value" || "$value" == "$placeholder" ]]
}
