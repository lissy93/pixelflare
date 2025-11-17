# Development Environment Configuration
# Run with: terraform apply -var-file=environments/dev/terraform.tfvars

module "pixflare" {
  source = "../../"

  cloudflare_api_token  = var.cloudflare_api_token
  cloudflare_account_id = var.cloudflare_account_id
  domain                = var.domain

  environment  = "dev"
  project_name = "pixflare"

  # Disable auth for easier development
  enable_access = false

  # Use dev subdomains
  subdomains = {
    app = "dev-app"
    api = "dev-api"
    cdn = "dev-cdn"
  }

  # Disable queues for simpler setup
  enable_queues = false
}

output "wrangler_config" {
  value = module.pixflare.wrangler_config
}

output "api_hash_secret" {
  value     = module.pixflare.api_hash_secret
  sensitive = true
}
