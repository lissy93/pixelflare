#!/usr/bin/env bash
# Shared color definitions with terminal detection
# FORCE_COLOR keeps the output readable in CI, where stdout is a pipe

if [[ -t 1 || -n "${FORCE_COLOR:-}" ]]; then
  export RED='\033[0;31m'
  export GREEN='\033[0;32m'
  export YELLOW='\033[1;33m'
  export BLUE='\033[0;34m'
  export CYAN='\033[0;36m'
  export PURPLE='\033[0;35m'
  export NC='\033[0m'
else
  export RED='' GREEN='' YELLOW='' BLUE='' CYAN='' PURPLE='' NC=''
fi
