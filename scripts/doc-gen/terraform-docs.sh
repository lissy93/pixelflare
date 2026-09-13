#!/usr/bin/env bash
# Terraform Docs Generator
# > Generates Terraform infrastructure reference using terraform-docs CLI.
# Inputs: terraform/*.tf, terraform/HEADER.md, terraform/FOOTER.md
# Outputs: packages/docs/deploy/reference/terraform.md

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TERRAFORM_DIR="$PROJECT_ROOT/terraform"
DOCS_FILE="$PROJECT_ROOT/packages/docs/deploy/reference/terraform.md"

echo "Generating Terraform documentation..."

if ! command -v terraform-docs &> /dev/null; then
    if [ -z "${CI:-}" ]; then
        echo "Skipping: terraform-docs is not installed (CI still checks these docs)"
        exit 0
    fi
    echo "Error: terraform-docs is not installed"
    echo "Install with: brew install terraform-docs (macOS) or see https://terraform-docs.io/"
    exit 1
fi

TFDOCS_VERSION=$(terraform-docs version | head -n1)
echo "Using $TFDOCS_VERSION"

CONFIG_FILE="$TERRAFORM_DIR/.terraform-docs.yml"
if [ -f "$CONFIG_FILE" ]; then
    echo "Using configuration: $CONFIG_FILE"
else
    echo "Warning: No .terraform-docs.yml found, using defaults"
fi

cd "$TERRAFORM_DIR"
terraform-docs markdown table . --output-file "$DOCS_FILE" --output-mode replace

echo "✓ Documentation generated successfully"
echo "  Output: $DOCS_FILE"
echo "  Lines: $(wc -l < "$DOCS_FILE")"
