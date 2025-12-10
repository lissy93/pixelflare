# Production Environment Configuration
# Run with: terraform apply -var-file=environments/production/terraform.tfvars

module "pixflare" {
  source = "../../"

  cloudflare_api_token  = var.cloudflare_api_token
  cloudflare_account_id = var.cloudflare_account_id
  domain                = var.domain

  environment  = "production"
  project_name = "pixflare"

  # Enable Auth.js authentication with GitHub OAuth
  auth_mode                  = "authjs"
  auth_secret                = var.auth_secret
  github_oauth_client_id     = var.github_oauth_client_id
  github_oauth_client_secret = var.github_oauth_client_secret

  # Restrict to specific users if needed
  allowed_emails        = var.allowed_emails
  allowed_email_domains = var.allowed_email_domains

  # Standard subdomains
  subdomains = {
    app = "app"
    api = "api"
    cdn = "cdn"
  }

  # Enable all features
  enable_queues        = true
  enable_worker_routes = true

  # Turnstile for bot protection
  turnstile_site_key   = var.turnstile_site_key
  turnstile_secret_key = var.turnstile_secret_key

  tags = {
    environment = "production"
    managed_by  = "terraform"
  }
}

output "wrangler_config" {
  value = module.pixflare.wrangler_config
}

output "api_hash_secret" {
  value     = module.pixflare.api_hash_secret
  sensitive = true
}

output "github_callback_url" {
  value = module.pixflare.github_callback_url
}

output "app_url" {
  value = module.pixflare.app_url
}

output "api_url" {
  value = module.pixflare.api_url
}
