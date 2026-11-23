variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone ID"
  type        = string
}

variable "name_prefix" {
  description = "Prefix for resource names"
  type        = string
}

variable "worker_script_name" {
  description = "Name suffix for Worker script"
  type        = string
}

variable "environment" {
  description = "Environment name"
  type        = string
}

# Bindings
variable "r2_bucket_id" {
  description = "R2 bucket name for binding"
  type        = string
}

variable "d1_database_id" {
  description = "D1 database ID for binding"
  type        = string
}

variable "kv_namespace_id" {
  description = "KV namespace ID for binding"
  type        = string
}

variable "variant_queue_name" {
  description = "Variant processing queue name for binding (optional)"
  type        = string
  default     = null
}

variable "backup_queue_name" {
  description = "Backup sync queue name for binding (optional)"
  type        = string
  default     = null
}

variable "webhook_queue_name" {
  description = "Webhook delivery queue name for binding (optional)"
  type        = string
  default     = null
}

# Environment variables
variable "cdn_public_host" {
  description = "CDN public hostname"
  type        = string
}

variable "api_host" {
  description = "API hostname"
  type        = string
}

variable "app_host" {
  description = "App hostname"
  type        = string
}

variable "frontend_host" {
  description = "Frontend hostname (Pages deployment)"
  type        = string
}

variable "auth_mode" {
  description = "Authentication mode: 'cloudflare' (Cloudflare Access), 'authjs' (Auth.js), or 'none'"
  type        = string
  default     = "cloudflare"
}

variable "auth_secret" {
  description = "Auth.js secret for JWT encryption"
  type        = string
  default     = ""
  sensitive   = true
}

variable "github_oauth_client_id" {
  description = "GitHub OAuth Client ID for Auth.js"
  type        = string
  default     = ""
}

variable "github_oauth_client_secret" {
  description = "GitHub OAuth Client Secret for Auth.js"
  type        = string
  default     = ""
  sensitive   = true
}

variable "google_oauth_client_id" {
  description = "Google OAuth Client ID for Auth.js"
  type        = string
  default     = ""
}

variable "google_oauth_client_secret" {
  description = "Google OAuth Client Secret for Auth.js"
  type        = string
  default     = ""
  sensitive   = true
}

variable "microsoft_oauth_client_id" {
  description = "Microsoft Entra ID OAuth Client ID for Auth.js"
  type        = string
  default     = ""
}

variable "microsoft_oauth_client_secret" {
  description = "Microsoft Entra ID OAuth Client Secret for Auth.js"
  type        = string
  default     = ""
  sensitive   = true
}

variable "cf_access_aud" {
  description = "Cloudflare Access audience tag"
  type        = string
  default     = ""
}

variable "cf_access_certs_url" {
  description = "Cloudflare Access certificates URL"
  type        = string
  default     = ""
}

variable "api_hash_secret" {
  description = "Secret for API key hashing"
  type        = string
  sensitive   = true
}

variable "upload_token_secret" {
  description = "Secret for HMAC signing of upload tokens"
  type        = string
  sensitive   = true
}

variable "backup_encryption_key" {
  description = "Encryption key for S3 backup credentials"
  type        = string
  sensitive   = true
  default     = ""
}

variable "encryption_root_key" {
  description = "Root encryption key for wrapping TMKs"
  type        = string
  sensitive   = true
  default     = ""
}

variable "turnstile_site_key" {
  description = "Turnstile site key"
  type        = string
  default     = ""
}

variable "turnstile_secret_key" {
  description = "Turnstile secret key"
  type        = string
  default     = ""
  sensitive   = true
}

# Analytics configuration
variable "analytics_realtime_enabled" {
  description = "Enable real-time D1 writes for analytics"
  type        = bool
  default     = true
}

variable "analytics_batch_enabled" {
  description = "Record traffic in Analytics Engine for the import"
  type        = bool
  default     = true
}

variable "analytics_aggregation_cron" {
  description = "Cron schedule for analytics aggregation"
  type        = string
  default     = "*/15 * * * *"
}

variable "cleanup_cron" {
  description = "Cron schedule for cleanup job"
  type        = string
  default     = "0 1 * * *"
}

variable "analytics_retention_days" {
  description = "Days to keep daily analytics, after which they shrink to monthly totals"
  type        = number
  default     = 400
}

variable "soft_delete_retention_days" {
  description = "Days to retain soft-deleted images"
  type        = number
  default     = 30
}

# Feature flags
variable "enable_ai_classification" {
  description = "Enable AI-powered image classification"
  type        = bool
  default     = false
}

variable "enable_ai_nsfw_detection" {
  description = "Enable AI-powered NSFW detection"
  type        = bool
  default     = false
}

variable "audit_log_enabled" {
  description = "Enable audit logging"
  type        = bool
  default     = true
}

variable "usage_limits_enabled" {
  description = "Enable usage limits"
  type        = bool
  default     = false
}

# ============================================================================
# Stripe Billing Configuration
# ============================================================================

variable "stripe_enabled" {
  description = "Enable Stripe billing and subscriptions"
  type        = bool
  default     = false
}

variable "github_sponsors_check_enabled" {
  description = "Enable GitHub Sponsors integration for automatic pro plan upgrades"
  type        = bool
  default     = false
}

variable "stripe_publishable_key" {
  description = "Stripe publishable key (safe to expose publicly)"
  type        = string
  default     = ""
}

variable "stripe_secret_key" {
  description = "Stripe secret API key for backend operations"
  type        = string
  default     = ""
  sensitive   = true
}

variable "stripe_webhook_secret" {
  description = "Stripe webhook signing secret for verifying webhook events"
  type        = string
  default     = ""
  sensitive   = true
}

variable "enable_custom_domains" {
  description = "Enable Cloudflare for SaaS custom domain feature"
  type        = bool
  default     = false
}

variable "custom_domain_fallback_cname" {
  description = "Fallback origin hostname for custom domains (e.g., domains.pixelflare.cc)"
  type        = string
  default     = ""
}

variable "cloudflare_zone_id" {
  description = "Cloudflare Zone ID for custom domain management"
  type        = string
  default     = ""
}

variable "cloudflare_api_token" {
  description = "Cloudflare API token for custom domain management"
  type        = string
  sensitive   = true
  default     = ""
}

# Worker configuration
variable "compatibility_date" {
  description = "Worker compatibility date"
  type        = string
  default     = "2024-11-01"
}

variable "compatibility_flags" {
  description = "Worker compatibility flags"
  type        = list(string)
  default     = []
}

# Worker custom domain routes
variable "enable_worker_routes" {
  description = "Configure custom domain routes for Workers (api.domain.com, cdn.domain.com)"
  type        = bool
  default     = true
}

variable "custom_domains" {
  description = "List of custom domains for the Worker"
  type        = list(string)
  default     = []
}

variable "r2_custom_domain" {
  description = "R2 custom domain for image resizing (e.g., r2.pixelflare.cc)"
  type        = string
  default     = null
}

# Analytics
variable "enable_analytics" {
  description = "Enable Analytics Engine binding"
  type        = bool
  default     = true
}

variable "analytics_dataset_name" {
  description = "Analytics Engine dataset name"
  type        = string
  default     = "pixflare_cdn_metrics"
}
