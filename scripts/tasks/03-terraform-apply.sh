#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/terraform"

[[ ! -d "$TERRAFORM_DIR" ]] && { echo "Terraform directory not found" >&2; exit 1; }

cd "$TERRAFORM_DIR"
terraform apply -auto-approve
