#!/usr/bin/env bash
# Terraform utilities for safe value extraction

source "$(dirname "${BASH_SOURCE[0]}")/string-utils.sh"

extract_tf_output() {
  local output_name="$1"
  local terraform_dir="${2:-terraform}"

  if [[ ! -d "$terraform_dir" ]]; then
    return 1
  fi

  (cd "$terraform_dir" && terraform output -raw "$output_name" 2>/dev/null) || echo ""
}

extract_tfvar() {
  local key="$1"
  local file="$2"

  [[ ! -f "$file" ]] && return 1

  awk -F '=' -v key="$key" '
    $1 ~ "^[[:space:]]*"key"[[:space:]]*$" {
      gsub(/^[[:space:]]*"?|"?[[:space:]]*$/, "", $2)
      print $2
      exit
    }
  ' "$file"
}

read_secret_from_terraform() {
  local secret_name="$1"
  local terraform_dir="${2:-terraform}"
  local tf_output_name
  tf_output_name=$(echo "$secret_name" | tr '[:upper:]' '[:lower:]')

  extract_tf_output "$tf_output_name" "$terraform_dir"
}

read_secret_from_env() {
  local secret_name="$1"
  local env_file="${2:-.env}"

  [[ ! -f "$env_file" ]] && return 1

  local value
  value=$(grep "^${secret_name}=" "$env_file" 2>/dev/null | cut -d'=' -f2- || echo "")
  [[ -n "$value" ]] && value=$(strip_quotes "$value")
  echo "$value"
}
