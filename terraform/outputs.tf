# ============================================================================
# Outputs
# ============================================================================

# Storage
output "r2_bucket_name" {
  description = "Name of the R2 bucket"
  value       = module.storage.r2_bucket_name
}

output "d1_database_id" {
  description = "ID of the D1 database"
  value       = module.storage.d1_database_id
}

output "d1_database_name" {
  description = "Name of the D1 database"
  value       = module.storage.d1_database_name
}

output "kv_namespace_id" {
  description = "ID of the KV namespace"
  value       = module.storage.kv_namespace_id
}

output "variant_queue_name" {
  description = "Name of the variant processing queue"
  value       = module.storage.variant_queue_name
}

output "backup_queue_name" {
  description = "Name of the backup sync queue"
  value       = module.storage.backup_queue_name
}

output "custom_domain_queue_name" {
  description = "Name of the custom domain verification queue"
  value       = module.storage.custom_domain_queue_name
}

output "webhook_queue_name" {
  description = "Name of the webhook delivery queue"
  value       = module.storage.webhook_queue_name
}

# Workers
output "worker_script_name" {
  description = "Name of the Worker script"
  value       = module.workers.worker_script_name
}

output "worker_custom_domains" {
  description = "Custom domains for the Worker"
  value       = module.workers.custom_domains
}

# Access (Authentication)
output "access_enabled" {
  description = "Whether Cloudflare Access is enabled"
  value       = var.enable_access
}

output "cf_access_aud" {
  description = "Cloudflare Access audience tag (for wrangler.toml)"
  value       = var.enable_access && length(module.access) > 0 ? module.access[0].app_aud_tag : "dev"
}

output "cf_access_certs_url" {
  description = "Cloudflare Access certificates URL (for wrangler.toml)"
  value       = var.enable_access && length(module.access) > 0 ? module.access[0].certs_url : ""
}

output "github_callback_url" {
  description = "GitHub OAuth callback URL (configure in GitHub OAuth App)"
  value       = var.enable_access && length(module.access) > 0 ? module.access[0].github_callback_url : ""
}

# Domains
output "app_url" {
  description = "Frontend application URL"
  value       = "https://${local.app_domain}"
}

output "api_url" {
  description = "API URL"
  value       = "https://${local.api_domain}"
}

output "cdn_url" {
  description = "CDN URL"
  value       = "https://${local.cdn_domain}"
}

output "r2_custom_domain" {
  description = "R2 custom domain for image resizing"
  value       = local.r2_custom_domain != "" ? "https://${local.r2_custom_domain}" : null
}

output "r2_custom_domain_instructions" {
  description = "Manual instructions for setting up R2 custom domain (if applicable)"
  value       = module.storage.r2_custom_domain_instructions
}

output "vectorize_index_name" {
  description = "Name of the Vectorize index for AI embeddings (if enabled)"
  value       = module.storage.vectorize_index_name
}

output "vectorize_setup_instructions" {
  description = "Manual instructions for creating Vectorize index (if applicable)"
  value       = module.storage.vectorize_setup_instructions
}

# Wrangler configuration
output "wrangler_config" {
  description = "Configuration values for wrangler.toml"
  value = {
    name                          = module.workers.worker_script_name
    r2_bucket_name                = module.storage.r2_bucket_name
    d1_database_id                = module.storage.d1_database_id
    d1_database_name              = module.storage.d1_database_name
    kv_namespace_id               = module.storage.kv_namespace_id
    variant_queue_name            = module.storage.variant_queue_name
    backup_queue_name             = module.storage.backup_queue_name
    custom_domain_queue_name      = module.storage.custom_domain_queue_name
    webhook_queue_name            = module.storage.webhook_queue_name
    vectorize_index_name          = module.storage.vectorize_index_name
    cf_access_aud                 = var.enable_access && length(module.access) > 0 ? module.access[0].app_aud_tag : "dev"
    cf_access_certs_url           = var.enable_access && length(module.access) > 0 ? module.access[0].certs_url : ""
    auth_mode                     = try(var.auth_mode, "cloudflare")
    github_oauth_client_id        = try(var.github_oauth_client_id, "")
    google_oauth_client_id        = try(var.google_oauth_client_id, "")
    cdn_public_host               = var.enable_gateway ? var.domain : local.cdn_domain
    api_host                      = var.enable_gateway ? "${var.domain}/api" : local.api_domain
    app_host                      = local.app_domain
    frontend_host                 = var.frontend_pages_host != "" ? var.frontend_pages_host : "${local.name_prefix}-frontend.pages.dev"
    r2_custom_domain              = local.r2_custom_domain
    enable_analytics              = var.enable_analytics
    analytics_dataset_name        = var.analytics_dataset_name
    analytics_realtime_enabled    = var.analytics_realtime_enabled
    analytics_batch_enabled       = var.analytics_batch_enabled
    analytics_aggregation_cron    = var.analytics_aggregation_cron
    cleanup_cron                  = var.cleanup_cron
    backup_sync_cron              = var.backup_sync_cron
    analytics_retention_days      = var.analytics_retention_days
    soft_delete_retention_days    = var.soft_delete_retention_days
    enable_ai_classification      = var.enable_ai_classification
    enable_ai_nsfw_detection      = var.enable_ai_nsfw_detection
    audit_log_enabled             = var.audit_log_enabled
    usage_limits_enabled          = var.usage_limits_enabled
    stripe_enabled                = var.stripe_enabled
    github_sponsors_check_enabled = var.github_sponsors_check_enabled
    stripe_publishable_key        = var.stripe_publishable_key
    enable_custom_domains         = var.enable_custom_domains
    custom_domain_fallback_cname  = var.enable_custom_domains ? "${var.custom_domain_fallback_subdomain}.${var.domain}" : ""
    cloudflare_zone_id            = var.enable_custom_domains ? (var.cloudflare_zone_id_for_custom_domains != "" ? var.cloudflare_zone_id_for_custom_domains : data.cloudflare_zone.main.id) : ""
    ai_batch_size                 = var.ai_batch_size
    ai_processing_timeout_ms      = var.ai_processing_timeout_ms
    ai_image_downscale_width      = var.ai_image_downscale_width
    ai_min_classification_score   = var.ai_min_classification_score
    ai_max_labels                 = var.ai_max_labels
    allowed_variants              = var.allowed_variants
    default_variant               = var.default_variant
    max_upload_bytes              = var.max_upload_bytes
    turnstile_site_key            = var.turnstile_site_key
  }
  sensitive = false
}

output "api_hash_secret" {
  description = "API hash secret (for secure storage)"
  value       = var.api_hash_secret != "" ? var.api_hash_secret : random_password.api_hash_secret[0].result
  sensitive   = true
}

output "upload_token_secret" {
  description = "Upload token secret for HMAC signing (for secure storage)"
  value       = var.upload_token_secret != "" ? var.upload_token_secret : random_password.upload_token_secret[0].result
  sensitive   = true
}

output "backup_encryption_key" {
  description = "Backup encryption key for S3 credentials (for secure storage)"
  value       = var.backup_encryption_key != "" ? var.backup_encryption_key : random_password.backup_encryption_key[0].result
  sensitive   = true
}

output "encryption_root_key" {
  description = "Root encryption key for wrapping TMKs (for secure storage)"
  value       = var.encryption_root_key != "" ? var.encryption_root_key : random_password.encryption_root_key[0].result
  sensitive   = true
}

output "turnstile_secret_key" {
  description = "Cloudflare Turnstile secret key (for secure storage)"
  value       = var.turnstile_secret_key
  sensitive   = true
}

output "github_oauth_client_secret" {
  description = "GitHub OAuth client secret (for secure storage)"
  value       = var.github_oauth_client_secret
  sensitive   = true
}

output "google_oauth_client_secret" {
  description = "Google OAuth client secret (for secure storage)"
  value       = var.google_oauth_client_secret
  sensitive   = true
}

# Pages (Frontend)
output "pages_project_name" {
  description = "Cloudflare Pages project name"
  value       = module.pages.project_name
}

output "pages_subdomain" {
  description = "Cloudflare Pages default subdomain"
  value       = module.pages.subdomain
}

output "pages_custom_domain" {
  description = "Custom domain for the Pages project"
  value       = module.pages.custom_domain
}

output "pages_deploy_command" {
  description = "Command to deploy the frontend"
  value       = module.pages.deploy_command
}

# Gateway
output "gateway_enabled" {
  description = "Whether the gateway worker is enabled"
  value       = var.enable_gateway
}

output "gateway_worker_name" {
  description = "Name of the gateway worker"
  value       = var.enable_gateway && length(module.gateway) > 0 ? module.gateway[0].gateway_worker_name : null
}
