# ============================================================================
# Remote State Backend - Cloudflare R2 (S3-compatible)
# ============================================================================
#
# State holds the generated secrets (encryption root key, api hash secret...)
# and every resource id, so CI and local runs MUST share one copy of it.
#
# Everything secret or account-specific comes from the environment, so this
# file is safe to commit. The deploy scripts load these from .env:
#   AWS_ACCESS_KEY_ID      R2 API token access key (state bucket only)
#   AWS_SECRET_ACCESS_KEY  R2 API token secret
#   AWS_ENDPOINT_URL_S3    https://<account_id>.r2.cloudflarestorage.com
# They are the names Terraform's S3 backend reads, nothing talks to AWS.
#
# Locking writes a .tflock object with a conditional request, no DynamoDB.
# It is best effort on R2, the deploy workflow also serialises runs.
#
# Setup, migration and force-unlock: terraform/README.md, "State Management"

terraform {
  backend "s3" {
    bucket = "pixflare-terraform-state"
    key    = "production/terraform.tfstate"
    region = "auto"

    use_lockfile = true

    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true
  }
}
