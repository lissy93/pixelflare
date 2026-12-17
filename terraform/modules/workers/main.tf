# ============================================================================
# Workers Module - Worker Script Configuration
# ============================================================================

# Note: This module creates the Worker script configuration and bindings.
# The actual code deployment is handled by Wrangler (wrangler deploy).
# This ensures Terraform manages infrastructure while Wrangler manages code.

# Worker Script (placeholder - actual code deployed via Wrangler)
resource "cloudflare_workers_script" "api" {
  account_id  = var.account_id
  script_name = "${var.name_prefix}-${var.worker_script_name}"

  # Placeholder content - will be replaced by Wrangler deploy
  content     = <<-EOT
    export default {
      async fetch(request, env) {
        return new Response('Deploy via Wrangler', { status: 503 });
      }
    }
  EOT
  main_module = "worker.js"

  # Compatibility settings
  compatibility_date  = var.compatibility_date
  compatibility_flags = var.compatibility_flags

  bindings = concat(
    [
      { type = "r2_bucket", name = "R2_BUCKET", bucket_name = var.r2_bucket_id },
      { type = "d1", name = "DB", id = var.d1_database_id },
      { type = "kv_namespace", name = "KV_CACHE", namespace_id = var.kv_namespace_id },

      # Environment variables (plain text)
      { type = "plain_text", name = "CDN_PUBLIC_HOST", text = var.cdn_public_host },
      { type = "plain_text", name = "API_HOST", text = var.api_host },
      { type = "plain_text", name = "APP_HOST", text = var.app_host },
      { type = "plain_text", name = "FRONTEND_HOST", text = var.frontend_host },
      { type = "plain_text", name = "ENVIRONMENT", text = var.environment },
      { type = "plain_text", name = "AUTH_MODE", text = var.auth_mode },

      # Feature flags
      { type = "plain_text", name = "AUDIT_LOG_ENABLED", text = tostring(var.audit_log_enabled) },
      { type = "plain_text", name = "USAGE_LIMITS_ENABLED", text = tostring(var.usage_limits_enabled) },
      { type = "plain_text", name = "STRIPE_ENABLED", text = tostring(var.stripe_enabled) },
      { type = "plain_text", name = "ENABLE_AI_CLASSIFICATION", text = tostring(var.enable_ai_classification) },
      { type = "plain_text", name = "ENABLE_AI_NSFW_DETECTION", text = tostring(var.enable_ai_nsfw_detection) },
      { type = "plain_text", name = "ENABLE_CUSTOM_DOMAINS", text = tostring(var.enable_custom_domains) },

      # Secrets
      { type = "secret_text", name = "API_HASH_SECRET", text = var.api_hash_secret },
      { type = "secret_text", name = "UPLOAD_TOKEN_SECRET", text = var.upload_token_secret },
    ],

    # Queues (if enabled)
    var.variant_queue_name != null ? [{ type = "queue", name = "VARIANT_QUEUE", queue_name = var.variant_queue_name }] : [],
    var.backup_queue_name != null ? [{ type = "queue", name = "BACKUP_QUEUE", queue_name = var.backup_queue_name }] : [],
    var.webhook_queue_name != null ? [{ type = "queue", name = "WEBHOOK_QUEUE", queue_name = var.webhook_queue_name }] : [],

    # Analytics Engine (if enabled)
    var.enable_analytics ? [{ type = "analytics_engine", name = "ANALYTICS", dataset = var.analytics_dataset_name }] : [],

    # Stripe billing
    var.stripe_enabled && var.stripe_publishable_key != "" ? [{ type = "plain_text", name = "STRIPE_PUBLISHABLE_KEY", text = var.stripe_publishable_key }] : [],
    var.stripe_enabled && var.stripe_secret_key != "" ? [{ type = "secret_text", name = "STRIPE_SECRET_KEY", text = var.stripe_secret_key }] : [],
    var.stripe_enabled && var.stripe_webhook_secret != "" ? [{ type = "secret_text", name = "STRIPE_WEBHOOK_SECRET", text = var.stripe_webhook_secret }] : [],

    # Custom domains configuration (Cloudflare zone ID is not sensitive, just an ID)
    var.enable_custom_domains && var.custom_domain_fallback_cname != "" ? [{ type = "plain_text", name = "CUSTOM_DOMAIN_FALLBACK_CNAME", text = var.custom_domain_fallback_cname }] : [],
    var.enable_custom_domains && var.cloudflare_zone_id != "" ? [{ type = "plain_text", name = "CLOUDFLARE_ZONE_ID", text = var.cloudflare_zone_id }] : [],
    var.enable_custom_domains && var.cloudflare_api_token != "" ? [{ type = "secret_text", name = "CLOUDFLARE_API_TOKEN", text = var.cloudflare_api_token }] : [],

    # Auth configuration (only if Access is enabled)
    var.cf_access_aud != "" ? [{ type = "plain_text", name = "CF_ACCESS_AUD", text = var.cf_access_aud }] : [],
    var.cf_access_certs_url != "" ? [{ type = "plain_text", name = "CF_ACCESS_CERTS_URL", text = var.cf_access_certs_url }] : [],

    # Turnstile (only if configured)
    var.turnstile_site_key != "" ? [{ type = "plain_text", name = "TURNSTILE_SITE_KEY", text = var.turnstile_site_key }] : [],
    var.turnstile_secret_key != "" ? [{ type = "secret_text", name = "TURNSTILE_SECRET_KEY", text = var.turnstile_secret_key }] : [],

    # R2 custom domain for image resizing (only if configured)
    var.r2_custom_domain != null && var.r2_custom_domain != "" ? [{ type = "plain_text", name = "R2_CUSTOM_DOMAIN", text = var.r2_custom_domain }] : [],

    var.backup_encryption_key != "" ? [{ type = "secret_text", name = "BACKUP_ENCRYPTION_KEY", text = var.backup_encryption_key }] : [],

    # Auth.js (only if auth_mode is authjs)
    var.auth_mode == "authjs" && var.auth_secret != "" ? [{ type = "secret_text", name = "AUTH_SECRET", text = var.auth_secret }] : [],
    var.auth_mode == "authjs" && var.github_oauth_client_id != "" ? [{ type = "plain_text", name = "GITHUB_OAUTH_CLIENT_ID", text = var.github_oauth_client_id }] : [],
    var.auth_mode == "authjs" && var.github_oauth_client_id != "" && var.github_oauth_client_secret != "" ? [{ type = "secret_text", name = "GITHUB_OAUTH_CLIENT_SECRET", text = var.github_oauth_client_secret }] : [],
    var.auth_mode == "authjs" && var.google_oauth_client_id != "" ? [{ type = "plain_text", name = "GOOGLE_OAUTH_CLIENT_ID", text = var.google_oauth_client_id }] : [],
    var.auth_mode == "authjs" && var.google_oauth_client_id != "" && var.google_oauth_client_secret != "" ? [{ type = "secret_text", name = "GOOGLE_OAUTH_CLIENT_SECRET", text = var.google_oauth_client_secret }] : [],
    var.auth_mode == "authjs" && var.microsoft_oauth_client_id != "" ? [{ type = "plain_text", name = "MICROSOFT_OAUTH_CLIENT_ID", text = var.microsoft_oauth_client_id }] : [],
    var.auth_mode == "authjs" && var.microsoft_oauth_client_id != "" && var.microsoft_oauth_client_secret != "" ? [{ type = "secret_text", name = "MICROSOFT_OAUTH_CLIENT_SECRET", text = var.microsoft_oauth_client_secret }] : [],
  )

  # Terraform only creates the script so the routes have a target. Wrangler owns
  # its code, bindings and settings after that, and v5 would upload over them
  lifecycle {
    ignore_changes = all
  }
}

# Worker custom domain routes (if enabled)
# Routes for api.domain.com and cdn.domain.com
# The Workers script will also be accessible at {script-name}.{account-subdomain}.workers.dev

resource "cloudflare_workers_route" "domains" {
  for_each = var.enable_worker_routes ? toset(var.custom_domains) : []

  zone_id = var.zone_id
  pattern = "${each.value}/*"
  script  = cloudflare_workers_script.api.script_name
}

# Fallback origin route for Cloudflare for SaaS custom domains
resource "cloudflare_workers_route" "custom_domain_fallback" {
  count = var.enable_custom_domains && var.custom_domain_fallback_cname != "" ? 1 : 0

  zone_id = var.zone_id
  pattern = "${var.custom_domain_fallback_cname}/*"
  script  = cloudflare_workers_script.api.script_name
}

# Wildcard route to catch all custom hostname traffic (for Cloudflare for SaaS)
resource "cloudflare_workers_route" "custom_hostnames_wildcard" {
  count = var.enable_custom_domains ? 1 : 0

  zone_id = var.zone_id
  pattern = "*/*"
  script  = cloudflare_workers_script.api.script_name
}

# Cloudflare for SaaS - Fallback Origin Configuration
# This configures the zone-level fallback origin for all custom hostnames
# The fallback origin must exist as a DNS record before it can be set
resource "cloudflare_custom_hostname_fallback_origin" "main" {
  count = var.enable_custom_domains && var.custom_domain_fallback_cname != "" ? 1 : 0

  zone_id = var.zone_id
  origin  = var.custom_domain_fallback_cname

  # Ensure DNS record exists before setting as fallback origin
  depends_on = [cloudflare_workers_route.custom_domain_fallback]
}

# Note: Queue consumer configuration is managed in wrangler.toml
# The queue binding above connects the worker to the queue
# Consumer settings (batch_size, max_retries, etc.) are set in wrangler.toml:
#
# [[queues.consumers]]
# queue = "queue-name"
# max_batch_size = 10
# max_batch_timeout = 30
# max_retries = 3
