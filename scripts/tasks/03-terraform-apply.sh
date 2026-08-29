#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

[[ ! -d "$TERRAFORM_DIR" ]] && { echo "Terraform directory not found" >&2; exit 1; }

# State backend credentials live in .env, same as every other secret
if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

cd "$TERRAFORM_DIR"

# Never prompt, CI has nobody to answer
export TF_INPUT=0
export TF_IN_AUTOMATION=1

# The plan file holds resolved secrets, so never leave it behind
trap 'rm -f "$TERRAFORM_DIR/tfplan"' EXIT

# Idempotent, picks up the remote backend and the provider lock file
terraform init -input=false

# Plan to a file and apply exactly that plan, so what you see is what ships
terraform plan -input=false -out=tfplan -detailed-exitcode && rc=0 || rc=$?
case "$rc" in
  0) echo "No infrastructure changes" ;;
  2) terraform apply -input=false tfplan ;;
  *) exit "$rc" ;;
esac
