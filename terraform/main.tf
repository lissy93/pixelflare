# ============================================================================
# Pixelflare CDN - Main Terraform Configuration
# ============================================================================

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# ============================================================================
# Local Values
# ============================================================================

locals {
  # Resource naming convention: {project}-{resource}-{environment}
  name_prefix = "${var.project_name}-${var.environment}"

  # Full domain names
  app_domain       = "${var.subdomains.app}.${var.domain}"
  api_domain       = "${var.subdomains.api}.${var.domain}"
  cdn_domain       = "${var.subdomains.cdn}.${var.domain}"
  r2_custom_domain = var.r2_subdomain != "" ? "${var.r2_subdomain}.${var.domain}" : ""

  # Common tags
  common_tags = merge(var.tags, {
    project     = var.project_name
    environment = var.environment
    managed_by  = "terraform"
  })
}

# ============================================================================
# Data Sources
# ============================================================================

data "cloudflare_zone" "main" {
  account_id = var.cloudflare_account_id
  name       = var.domain
}

# ============================================================================
# Random Resources
# ============================================================================

# Generate API hash secret if not provided
resource "random_password" "api_hash_secret" {
  count   = var.api_hash_secret == "" ? 1 : 0
  length  = 64
  special = false
}

# Generate upload token secret if not provided
resource "random_password" "upload_token_secret" {
  count   = var.upload_token_secret == "" ? 1 : 0
  length  = 64
  special = false
}

# Generate backup encryption key if not provided
resource "random_password" "backup_encryption_key" {
  count   = var.backup_encryption_key == "" ? 1 : 0
  length  = 64
  special = false
}

# Generate encryption root key if not provided
resource "random_password" "encryption_root_key" {
  count   = var.encryption_root_key == "" ? 1 : 0
  length  = 64
  special = false
}

# ============================================================================
# Storage Module
# ============================================================================

module "storage" {
  source = "./modules/storage"

  account_id  = var.cloudflare_account_id
  name_prefix = local.name_prefix
  environment = var.environment

  r2_bucket_name    = var.r2_bucket_name
  d1_database_name  = var.d1_database_name
  kv_namespace_name = var.kv_namespace_name

  enable_queues    = var.enable_queues
  enable_vectorize = var.enable_vectorize

  # R2 custom domain for image resizing
  zone_id          = data.cloudflare_zone.main.id
  r2_custom_domain = local.r2_custom_domain
}

# ============================================================================
# Access Module (Authentication)
# ============================================================================

module "access" {
  source = "./modules/access"
  # Only enable Cloudflare Access when auth_mode is "cloudflare"
  # When auth_mode is "authjs" or "none", Cloudflare Access is disabled
  count = var.auth_mode == "cloudflare" ? 1 : 0

  account_id  = var.cloudflare_account_id
  team_domain = var.access_team_domain

  # In gateway mode, use root domain for path-based access
  app_domain  = var.enable_gateway ? var.domain : local.app_domain
  api_domain  = local.api_domain
  use_gateway = var.enable_gateway

  project_name     = var.project_name
  environment      = var.environment
  session_duration = var.session_duration

  # Construct github_oauth object from flat variables if they exist
  github_oauth = var.github_oauth_client_id != "" && var.github_oauth_client_secret != "" ? {
    client_id     = var.github_oauth_client_id
    client_secret = var.github_oauth_client_secret
  } : null

  allowed_emails        = var.allowed_emails
  allowed_email_domains = var.allowed_email_domains
}

# ============================================================================
# DNS Module
# ============================================================================

module "dns" {
  source = "./modules/dns"
  count  = var.enable_worker_routes ? 1 : 0

  zone_id    = data.cloudflare_zone.main.id
  account_id = var.cloudflare_account_id

  subdomains = var.subdomains
  domain     = var.domain

  worker_script_name = "${local.name_prefix}-${var.worker_script_name}"

  # Skip CDN DNS record if R2 custom domain uses the same subdomain (R2 auto-creates it)
  skip_cdn_dns_record = var.r2_subdomain == var.subdomains.cdn

  # Add fallback origin DNS record for custom domains feature
  additional_records = var.enable_custom_domains ? {
    custom_domain_fallback = {
      name    = var.custom_domain_fallback_subdomain
      type    = "AAAA"
      content = "100::" # Dummy IPv6 for proxied Workers
      proxied = true
      ttl     = 1
    }
  } : {}
}

# ============================================================================
# Workers Module
# ============================================================================

module "workers" {
  source = "./modules/workers"

  account_id = var.cloudflare_account_id
  zone_id    = data.cloudflare_zone.main.id

  name_prefix        = local.name_prefix
  worker_script_name = var.worker_script_name
  environment        = var.environment

  # Worker configuration
  compatibility_flags = ["nodejs_compat"]

  # Bindings
  r2_bucket_id       = module.storage.r2_bucket_id
  d1_database_id     = module.storage.d1_database_id
  kv_namespace_id    = module.storage.kv_namespace_id
  variant_queue_name = var.enable_queues ? module.storage.variant_queue_name : null
  backup_queue_name  = var.enable_queues ? module.storage.backup_queue_name : null

  # Environment variables
  # With gateway: CDN URLs use root domain (pixelflare.cc/user/album/file)
  # Without gateway: CDN URLs use subdomain (cdn.pixelflare.cc/user/album/file)
  cdn_public_host = var.enable_gateway ? var.domain : local.cdn_domain
  # API_HOST includes /api path when gateway is enabled (for upload URLs)
  api_host      = var.enable_gateway ? "${var.domain}/api" : local.api_domain
  app_host      = var.enable_gateway ? var.domain : local.app_domain
  frontend_host = var.frontend_pages_host != "" ? var.frontend_pages_host : "${local.name_prefix}-frontend.pages.dev"

  # Auth configuration
  auth_mode = var.auth_mode
  # Only set CF Access values when using Cloudflare Access mode
  cf_access_aud       = var.auth_mode == "cloudflare" && length(module.access) > 0 ? module.access[0].app_aud_tag : ""
  cf_access_certs_url = var.auth_mode == "cloudflare" && length(module.access) > 0 ? module.access[0].certs_url : ""
  # Auth.js secrets
  auth_secret                   = var.auth_secret
  github_oauth_client_id        = var.github_oauth_client_id
  github_oauth_client_secret    = var.github_oauth_client_secret
  google_oauth_client_id        = var.google_oauth_client_id
  google_oauth_client_secret    = var.google_oauth_client_secret
  microsoft_oauth_client_id     = var.microsoft_oauth_client_id
  microsoft_oauth_client_secret = var.microsoft_oauth_client_secret

  # Security
  api_hash_secret       = var.api_hash_secret != "" ? var.api_hash_secret : random_password.api_hash_secret[0].result
  upload_token_secret   = var.upload_token_secret != "" ? var.upload_token_secret : random_password.upload_token_secret[0].result
  backup_encryption_key = var.backup_encryption_key != "" ? var.backup_encryption_key : random_password.backup_encryption_key[0].result
  encryption_root_key   = var.encryption_root_key != "" ? var.encryption_root_key : random_password.encryption_root_key[0].result

  # Turnstile
  turnstile_site_key   = var.turnstile_site_key
  turnstile_secret_key = var.turnstile_secret_key

  # Analytics
  enable_analytics           = var.enable_analytics
  analytics_dataset_name     = var.analytics_dataset_name
  analytics_realtime_enabled = var.analytics_realtime_enabled
  analytics_batch_enabled    = var.analytics_batch_enabled
  analytics_aggregation_cron = var.analytics_aggregation_cron
  cleanup_cron               = var.cleanup_cron
  analytics_retention_days   = var.analytics_retention_days
  soft_delete_retention_days = var.soft_delete_retention_days

  # Feature flags
  enable_ai_classification = var.enable_ai_classification
  enable_ai_nsfw_detection = var.enable_ai_nsfw_detection
  audit_log_enabled        = var.audit_log_enabled
  usage_limits_enabled     = var.usage_limits_enabled

  # Stripe billing
  stripe_enabled                = var.stripe_enabled
  github_sponsors_check_enabled = var.github_sponsors_check_enabled
  stripe_publishable_key        = var.stripe_publishable_key
  stripe_secret_key             = var.stripe_secret_key
  stripe_webhook_secret         = var.stripe_webhook_secret

  # Worker custom domain routes
  enable_worker_routes = var.enable_worker_routes
  custom_domains       = var.enable_worker_routes ? [local.api_domain, local.cdn_domain] : []

  # Custom domains feature (Cloudflare for SaaS)
  enable_custom_domains        = var.enable_custom_domains
  custom_domain_fallback_cname = var.enable_custom_domains ? "${var.custom_domain_fallback_subdomain}.${var.domain}" : ""
  cloudflare_zone_id           = var.enable_custom_domains ? (var.cloudflare_zone_id_for_custom_domains != "" ? var.cloudflare_zone_id_for_custom_domains : data.cloudflare_zone.main.id) : ""
  cloudflare_api_token         = var.cloudflare_api_token_for_custom_domains

  # R2 custom domain for image resizing
  r2_custom_domain = module.storage.r2_custom_domain
}

# ============================================================================
# Pages Module (Frontend)
# ============================================================================

module "pages" {
  source = "./modules/pages"

  account_id = var.cloudflare_account_id
  zone_id    = data.cloudflare_zone.main.id

  project_name  = "${local.name_prefix}-frontend"
  app_domain    = local.app_domain
  app_subdomain = var.subdomains.app
  # When gateway is enabled, don't set api_host - frontend will use relative path '/api'
  # When gateway is disabled, use the subdomain 'api.domain.com'
  api_host = var.enable_gateway ? "" : local.api_domain

  # Build configuration
  build_command   = "pnpm install && pnpm build"
  destination_dir = "packages/frontend/.svelte-kit/cloudflare"
  root_dir        = "/"
}

# ============================================================================
# Security Module (WAF Rules)
# ============================================================================

module "security" {
  source = "./modules/security"

  zone_id = data.cloudflare_zone.main.id

  # R2 bucket protection
  enable_r2_protection = var.enable_r2_protection
  r2_custom_domain     = local.r2_custom_domain
}

# ============================================================================
# Gateway Module (Single Domain Routing)
# ============================================================================

module "gateway" {
  source = "./modules/gateway"
  count  = var.enable_gateway ? 1 : 0

  account_id  = var.cloudflare_account_id
  zone_id     = data.cloudflare_zone.main.id
  name_prefix = local.name_prefix
  environment = var.environment

  # Worker configuration
  compatibility_flags = ["nodejs_compat"]

  domain          = var.domain
  api_worker_name = module.workers.worker_script_name
  frontend_host   = var.frontend_pages_host != "" ? var.frontend_pages_host : "${local.name_prefix}-frontend.pages.dev"
  docs_host       = var.docs_pages_host != "" ? var.docs_pages_host : "${local.name_prefix}-docs.pages.dev"
}

# ============================================================================
# Redirects Module (Old Subdomains -> New Paths)
# ============================================================================

module "redirects" {
  source = "./modules/redirects"
  count  = var.enable_gateway && var.enable_subdomain_redirects ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  domain  = var.domain

  app_subdomain = var.subdomains.app
  api_subdomain = var.subdomains.api
  cdn_subdomain = var.subdomains.cdn
}

# ============================================================================
# Monitoring Module (Health Checks & Notifications)
# ============================================================================

module "monitoring" {
  source = "./modules/monitoring"

  account_id  = var.cloudflare_account_id
  zone_id     = data.cloudflare_zone.main.id
  name_prefix = local.name_prefix
  # Use gateway path if enabled, otherwise use subdomain
  api_domain = var.enable_gateway ? "${var.domain}/api" : local.api_domain

  # Feature flags
  enable_health_checks = var.enable_health_checks
  enable_notifications = var.enable_notifications

  # Notification destinations
  notification_emails       = var.notification_emails
  notification_webhook_ids  = var.notification_webhook_ids
  pagerduty_integration_ids = var.pagerduty_integration_ids
}
