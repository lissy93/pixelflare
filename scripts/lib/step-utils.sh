#!/usr/bin/env bash
# Step execution utilities

STEP_COUNT=0
STEP_SUCCESS=0
STEP_FAILED=0

print_banner() {
  local title="$1"
  echo ""
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${CYAN}${title}${NC}"
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo ""
}

run_step() {
  local step_name="$1"
  local step_command="$2"
  local allow_failure="${3:-false}"

  STEP_COUNT=$((STEP_COUNT + 1))

  print_banner "Step $STEP_COUNT: $step_name"

  if ${DRY_RUN:-false}; then
    echo -e "${YELLOW}[DRY RUN]${NC} Would execute: $step_command"
    echo -e "${BLUE}⊙ SKIP${NC}  (dry run mode)"
    return 0
  fi

  if eval "$step_command"; then
    echo ""
    echo -e "${GREEN}✓ SUCCESS${NC}  $step_name"
    STEP_SUCCESS=$((STEP_SUCCESS + 1))
    return 0
  else
    echo ""
    if $allow_failure; then
      echo -e "${YELLOW}⚠ WARNING${NC}  $step_name (non-critical failure)"
      STEP_SUCCESS=$((STEP_SUCCESS + 1))
      return 0
    else
      echo -e "${RED}✗ FAILED${NC}  $step_name"
      STEP_FAILED=$((STEP_FAILED + 1))
      return 1
    fi
  fi
}
