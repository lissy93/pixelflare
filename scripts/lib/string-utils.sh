#!/usr/bin/env bash
# String manipulation utilities

strip_quotes() {
  local value="$1"
  value="${value#\"}"
  value="${value%\"}"
  value="${value#\'}"
  value="${value%\'}"
  echo "$value"
}

csv_to_tf_array() {
  local csv="$1"
  local -a items
  IFS=',' read -ra items <<< "$csv"

  local result=""
  for item in "${items[@]}"; do
    item="$(echo -n "$item" | xargs)"
    [[ -z "$item" ]] && continue
    [[ -n "$result" ]] && result+=", "
    result+="\"$item\""
  done
  echo "$result"
}
