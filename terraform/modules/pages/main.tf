# ============================================================================
# Cloudflare Pages Module - Frontend Hosting
# ============================================================================

# Note: This module creates the Pages project and custom domain.
# The actual code deployment is handled by Wrangler:
#   npx wrangler pages deploy .svelte-kit/cloudflare --project-name=<project_name>

resource "cloudflare_pages_project" "frontend" {
  account_id        = var.account_id
  name              = var.project_name
  production_branch = var.production_branch

  build_config = {
    build_caching   = true
    build_command   = var.build_command
    destination_dir = var.destination_dir
    root_dir        = var.root_dir
  }

  deployment_configs = {
    production = {
      compatibility_date  = var.compatibility_date
      compatibility_flags = var.compatibility_flags
      fail_open           = false # v5 defaults to true, v4 and the live project use false

      # Only set VITE_API_URL if api_host is provided (subdomain mode)
      # If not set, frontend defaults to '/api' (gateway mode)
      env_vars = var.api_host != "" ? {
        VITE_API_URL = { type = "plain_text", value = "https://${var.api_host}" }
      } : {}
    }

    preview = {
      compatibility_date  = var.compatibility_date
      compatibility_flags = var.compatibility_flags
      fail_open           = false # v5 defaults to true, v4 and the live project use false

      # Only set VITE_API_URL if api_host is provided (subdomain mode)
      # If not set, frontend defaults to '/api' (gateway mode)
      env_vars = var.api_host != "" ? {
        VITE_API_URL = { type = "plain_text", value = "https://${var.api_host}" }
      } : {}
    }
  }

  # Wrangler sets this hash when it deploys the frontend, so leave it to Wrangler
  lifecycle {
    ignore_changes = [
      deployment_configs.production.wrangler_config_hash,
      deployment_configs.preview.wrangler_config_hash,
    ]
  }
}

# Custom domain for Pages
resource "cloudflare_pages_domain" "app" {
  account_id   = var.account_id
  project_name = cloudflare_pages_project.frontend.name
  name         = var.app_domain
}

# Provider v5 renamed cloudflare_record
moved {
  from = cloudflare_record.pages_cname
  to   = cloudflare_dns_record.pages_cname
}

# DNS record pointing to Pages (required for custom domain)
resource "cloudflare_dns_record" "pages_cname" {
  zone_id = var.zone_id
  name    = var.app_domain
  content = "${cloudflare_pages_project.frontend.name}.pages.dev"
  type    = "CNAME"
  proxied = true
  ttl     = 1 # Auto TTL when proxied
}
