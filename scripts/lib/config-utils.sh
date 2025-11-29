#!/usr/bin/env bash
# Configuration loading utilities

load_env_file() {
  local env_file="${1:-.env}"
  local root_dir="${2:-.}"

  local env_path="$root_dir/$env_file"

  if [[ -f "$env_path" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$env_path"
    set +a
    return 0
  else
    echo -e "${YELLOW}Warning: $env_file not found at $env_path${NC}" >&2
    return 1
  fi
}

validate_required_env() {
  local required_vars=("$@")
  local missing=()

  for var in "${required_vars[@]}"; do
    if [[ -z "${!var}" ]]; then
      missing+=("$var")
    fi
  done

  if [[ ${#missing[@]} -gt 0 ]]; then
    echo -e "${RED}Error: Missing required environment variables:${NC}" >&2
    for var in "${missing[@]}"; do
      echo "  - $var" >&2
    done
    return 1
  fi

  return 0
}
