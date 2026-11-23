# ============================================================================
# Required Variables
# ============================================================================

variable "cloudflare_api_token" {
  description = "Cloudflare API token with appropriate permissions"
  type        = string
  sensitive   = true
}

variable "cloudflare_account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "domain" {
  description = "Base domain for the application (e.g., pixelflare.cc)"
  type        = string
}

# ============================================================================
# Environment Configuration
# ============================================================================

variable "environment" {
  description = "Environment name (dev, staging, production)"
  type        = string
  default     = "production"

  validation {
    condition     = contains(["dev", "staging", "production"], var.environment)
    error_message = "Environment must be one of: dev, staging, production."
  }
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "pixflare"
}

# ============================================================================
# Authentication Configuration
# ============================================================================

variable "enable_access" {
  description = "Enable Cloudflare Access authentication"
  type        = bool
  default     = true
}

variable "access_team_domain" {
  description = "Cloudflare Access team domain (e.g., 'as93' for as93.cloudflareaccess.com)"
  type        = string
  default     = ""
}

variable "github_oauth_client_secret" {
  description = "GitHub OAuth Client Secret for Better Auth. Set via .env file"
  type        = string
  default     = ""
  sensitive   = true
}

variable "google_oauth_client_secret" {
  description = "Google OAuth Client Secret for Better Auth. Set via .env file"
  type        = string
  default     = ""
  sensitive   = true
}

variable "allowed_emails" {
  description = "List of email addresses allowed to access the application (optional, in addition to GitHub)"
  type        = list(string)
  default     = []
}

variable "allowed_email_domains" {
  description = "List of email domains allowed to access the application"
  type        = list(string)
  default     = []
}

variable "session_duration" {
  description = "Access session duration"
  type        = string
  default     = "24h"
}

# ============================================================================
# Auth.js Configuration
# ============================================================================

variable "auth_mode" {
  description = "Authentication mode: 'cloudflare' (Cloudflare Access), 'authjs' (Auth.js), or 'none' (dev only)"
  type        = string
  default     = "cloudflare"

  validation {
    condition     = contains(["none", "cloudflare", "authjs"], var.auth_mode)
    error_message = "auth_mode must be one of: none, cloudflare, authjs."
  }
}

variable "auth_secret" {
  description = "Auth.js secret for JWT encryption (required when auth_mode is 'authjs'). Set via TF_VAR_auth_secret or AUTH_SECRET"
  type        = string
  default     = ""
  sensitive   = true
}

variable "github_oauth_client_id" {
  description = "GitHub OAuth Client ID for Auth.js (optional). Set via TF_VAR_github_oauth_client_id or GITHUB_OAUTH_CLIENT_ID"
  type        = string
  default     = ""
}

variable "google_oauth_client_id" {
  description = "Google OAuth Client ID for Auth.js (optional). Set via TF_VAR_google_oauth_client_id or GOOGLE_OAUTH_CLIENT_ID"
  type        = string
  default     = ""
}

variable "microsoft_oauth_client_id" {
  description = "Microsoft Entra ID OAuth Client ID for Auth.js (optional). Set via TF_VAR_microsoft_oauth_client_id or MICROSOFT_OAUTH_CLIENT_ID"
  type        = string
  default     = ""
}

variable "microsoft_oauth_client_secret" {
  description = "Microsoft Entra ID OAuth Client Secret for Auth.js. Set via .env file"
  type        = string
  default     = ""
  sensitive   = true
}

# ============================================================================
# Subdomain Configuration
# ============================================================================

variable "subdomains" {
  description = "Subdomain configuration"
  type = object({
    app = string
    api = string
    cdn = string
  })
  default = {
    app = "app"
    api = "api"
    cdn = "cdn"
  }
}

# ============================================================================
# Storage Configuration
# ============================================================================

variable "r2_bucket_name" {
  description = "Name for the R2 bucket (will be prefixed with project and environment)"
  type        = string
  default     = "images"
}

variable "r2_subdomain" {
  description = "Subdomain for R2 custom domain (e.g., 'r2' for r2.example.com). Required for image resizing. Must be DIFFERENT from cdn subdomain."
  type        = string
  default     = "r2"
}

variable "d1_database_name" {
  description = "Name for the D1 database (will be prefixed with project and environment)"
  type        = string
  default     = "db"
}

variable "kv_namespace_name" {
  description = "Name for the KV namespace (will be prefixed with project and environment)"
  type        = string
  default     = "cache"
}

# ============================================================================
# Worker Configuration
# ============================================================================

variable "worker_script_name" {
  description = "Name for the Worker script"
  type        = string
  default     = "api"
}

variable "api_hash_secret" {
  description = "Secret for hashing API keys (auto-generated if not provided)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "upload_token_secret" {
  description = "Secret for HMAC signing of upload tokens (auto-generated if not provided)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "backup_encryption_key" {
  description = "Encryption key for S3 backup credentials (auto-generated if not provided)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "encryption_root_key" {
  description = "Root encryption key for wrapping TMKs (auto-generated if not provided)"
  type        = string
  default     = ""
  sensitive   = true
}

# ============================================================================
# Turnstile Configuration
# ============================================================================

variable "turnstile_site_key" {
  description = "Cloudflare Turnstile site key"
  type        = string
  default     = ""
}

variable "turnstile_secret_key" {
  description = "Cloudflare Turnstile secret key"
  type        = string
  default     = ""
  sensitive   = true
}

# ============================================================================
# Feature Flags
# ============================================================================

variable "enable_worker_routes" {
  description = "Configure custom domain routes for Workers (api.domain.com, cdn.domain.com)"
  type        = bool
  default     = true
}

variable "enable_queues" {
  description = "Enable Cloudflare Queues for background jobs, like backups, webhooks and AI classification. The Workers Free plan includes 10,000 operations a day."
  type        = bool
  default     = true
}

variable "enable_vectorize" {
  description = "Enable Cloudflare Vectorize for AI image embeddings and semantic search (requires Workers Paid plan with AI)"
  type        = bool
  default     = false
}

variable "enable_ai_classification" {
  description = "Enable AI-powered image classification and tagging (requires Workers AI)"
  type        = bool
  default     = false
}

variable "enable_ai_nsfw_detection" {
  description = "Enable AI-powered NSFW content detection (requires Workers AI)"
  type        = bool
  default     = false
}

variable "audit_log_enabled" {
  description = "Enable audit logging for all resource changes"
  type        = bool
  default     = true
}

variable "usage_limits_enabled" {
  description = "Enable per-user upload quotas and usage limits"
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
  description = "Enable Cloudflare for SaaS custom domain feature (allows users to serve images from their own domains)"
  type        = bool
  default     = false
}

variable "custom_domain_fallback_subdomain" {
  description = "Subdomain for custom domain fallback origin (e.g., 'domains' for domains.pixelflare.cc)"
  type        = string
  default     = "domains"
}

variable "cloudflare_zone_id_for_custom_domains" {
  description = "Cloudflare Zone ID for custom domain management (optional, can also use main zone)"
  type        = string
  default     = ""
}

variable "cloudflare_api_token_for_custom_domains" {
  description = "Cloudflare API token for custom domain management (with SSL and Certificates Edit permission)"
  type        = string
  sensitive   = true
  default     = ""
}

variable "ai_batch_size" {
  description = "Number of images to process per AI queue batch"
  type        = number
  default     = 5
}

variable "ai_processing_timeout_ms" {
  description = "Timeout for AI processing in milliseconds"
  type        = number
  default     = 30000
}

variable "ai_image_downscale_width" {
  description = "Width to downscale images to before AI processing"
  type        = number
  default     = 384
}

variable "ai_min_classification_score" {
  description = "Minimum confidence score for AI classification labels (0.0-1.0)"
  type        = number
  default     = 0.3
}

variable "ai_max_labels" {
  description = "Maximum number of labels to store per image"
  type        = number
  default     = 10
}

variable "allowed_variants" {
  description = "JSON array of allowed variant presets"
  type        = string
  default     = "[\"w128\",\"w256\",\"w512\",\"w1024\",\"w1536\",\"w2048\",\"thumb\",\"og-image\"]"
}

variable "default_variant" {
  description = "Default variant preset for image URLs"
  type        = string
  default     = "w1024"
}

variable "max_upload_bytes" {
  description = "Maximum upload size in bytes"
  type        = number
  default     = 104857600 # 100 MB
}

variable "enable_analytics" {
  description = "Enable Analytics Engine for tracking CDN usage metrics (bandwidth, requests). Free tier: 10M writes/month, 1M queries/month."
  type        = bool
  default     = true
}

variable "analytics_dataset_name" {
  description = "Name for the Analytics Engine dataset"
  type        = string
  default     = "pixflare_cdn_metrics"
}

variable "analytics_realtime_enabled" {
  description = "Write each image request straight to D1 for instant stats (higher D1 usage). If false, the Analytics Engine import fills D1 instead."
  type        = bool
  default     = true
}

variable "analytics_batch_enabled" {
  description = "Record traffic in Analytics Engine, for the analytics job to import into D1. The import needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN secrets."
  type        = bool
  default     = true
}

variable "analytics_aggregation_cron" {
  description = "Cron schedule for analytics aggregation job (format: 'minute hour day month weekday')"
  type        = string
  default     = "*/15 * * * *" # Every 15 minutes
}

variable "cleanup_cron" {
  description = "Cron schedule for cleanup job (delete old soft-deleted images)"
  type        = string
  default     = "0 1 * * *" # Daily at 1 AM UTC
}

variable "backup_sync_cron" {
  description = "Cron schedule for S3 backup sync job"
  type        = string
  default     = "0 3 * * *" # Daily at 3 AM UTC
}

variable "analytics_retention_days" {
  description = "Days to keep daily analytics in D1, after which they shrink to monthly totals"
  type        = number
  default     = 400
}

variable "soft_delete_retention_days" {
  description = "Number of days to retain soft-deleted images before permanent deletion"
  type        = number
  default     = 30
}

# ============================================================================
# Security Configuration
# ============================================================================

variable "enable_r2_protection" {
  description = "Enable WAF rule to block direct R2 bucket access (only allows Worker/Image Resizing)"
  type        = bool
  default     = true
}

variable "enable_gateway" {
  description = "Enable gateway worker for single-domain routing (pixelflare.cc/* instead of subdomains)"
  type        = bool
  default     = true
}

variable "frontend_pages_host" {
  description = "Frontend Cloudflare Pages hostname (e.g., pixflare-frontend.pages.dev)"
  type        = string
  default     = ""
}

variable "docs_pages_host" {
  description = "Docs Cloudflare Pages hostname (e.g., pixflare-docs.pages.dev)"
  type        = string
  default     = ""
}

variable "enable_subdomain_redirects" {
  description = "Enable 301 redirects from old subdomains to new path-based URLs (only applies if enable_gateway is true)"
  type        = bool
  default     = true
}

# ============================================================================
# Monitoring & Observability Configuration
# ============================================================================

variable "enable_health_checks" {
  description = "Enable Cloudflare Health Checks for API endpoint monitoring (checks /v1/status every 60s from multiple regions)"
  type        = bool
  default     = true
}

variable "enable_notifications" {
  description = "Enable notification policies for alerts (requires notification destinations configured in Cloudflare dashboard)"
  type        = bool
  default     = true
}

# Note: Workers usage, billing, and SSL alerts are not supported via Terraform
# Configure these manually in the Cloudflare dashboard if needed

variable "notification_emails" {
  description = "List of Cloudflare notification email integration IDs for alerts. Get IDs from: https://dash.cloudflare.com/?to=/:account/notifications/destinations"
  type        = list(string)
  default     = []
  # Example: ["1a2b3c4d5e6f7g8h9i0j", "2b3c4d5e6f7g8h9i0j1k"]
}

variable "notification_webhook_ids" {
  description = "List of Cloudflare notification webhook integration IDs for critical alerts (Slack, Discord, PagerDuty, custom webhooks)"
  type        = list(string)
  default     = []
  # Example: ["webhook_abc123", "webhook_def456"]
}

variable "pagerduty_integration_ids" {
  description = "List of PagerDuty integration IDs for critical incidents"
  type        = list(string)
  default     = []
}

# ============================================================================
# Tags
# ============================================================================

variable "tags" {
  description = "Tags to apply to resources (where supported)"
  type        = map(string)
  default     = {}
}
