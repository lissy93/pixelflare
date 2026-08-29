# ============================================================================
# Workers Module - Worker Script Configuration
# ============================================================================

# Note: This module creates the Worker script configuration and bindings.
# The actual code deployment is handled by Wrangler (wrangler deploy).
# This ensures Terraform manages infrastructure while Wrangler manages code.

# Worker Script (placeholder - actual code deployed via Wrangler)
resource "cloudflare_workers_script" "api" {
  account_id = var.account_id
  name       = "${var.name_prefix}-${var.worker_script_name}"

  # Placeholder content - will be replaced by Wrangler deploy
  content = <<-EOT
    export default {
      async fetch(request, env) {
        return new Response('Deploy via Wrangler', { status: 503 });
      }
    }
  EOT

  # Compatibility settings
  compatibility_date  = var.compatibility_date
  compatibility_flags = var.compatibility_flags

  module = true

  # R2 Bucket binding
  r2_bucket_binding {
    name        = "R2_BUCKET"
    bucket_name = var.r2_bucket_id
  }

  # D1 Database binding
  d1_database_binding {
    name        = "DB"
    database_id = var.d1_database_id
  }

  # KV Namespace binding
  kv_namespace_binding {
    name         = "KV_CACHE"
    namespace_id = var.kv_namespace_id
  }

  # Variant queue binding (if enabled)
  dynamic "queue_binding" {
    for_each = var.variant_queue_name != null ? [1] : []
    content {
      binding = "VARIANT_QUEUE"
      queue   = var.variant_queue_name
    }
  }

  # Backup queue binding (if enabled)
  dynamic "queue_binding" {
    for_each = var.backup_queue_name != null ? [1] : []
    content {
      binding = "BACKUP_QUEUE"
      queue   = var.backup_queue_name
    }
  }

  # Webhook queue binding (if enabled)
  dynamic "queue_binding" {
    for_each = var.webhook_queue_name != null ? [1] : []
    content {
      binding = "WEBHOOK_QUEUE"
      queue   = var.webhook_queue_name
    }
  }

  # Analytics Engine binding (if enabled)
  dynamic "analytics_engine_binding" {
    for_each = var.enable_analytics ? [1] : []
    content {
      name    = "ANALYTICS"
      dataset = var.analytics_dataset_name
    }
  }

  # Environment variables (plain text)
  plain_text_binding {
    name = "CDN_PUBLIC_HOST"
    text = var.cdn_public_host
  }

  plain_text_binding {
    name = "API_HOST"
    text = var.api_host
  }

  plain_text_binding {
    name = "APP_HOST"
    text = var.app_host
  }

  plain_text_binding {
    name = "FRONTEND_HOST"
    text = var.frontend_host
  }

  plain_text_binding {
    name = "ENVIRONMENT"
    text = var.environment
  }

  plain_text_binding {
    name = "AUTH_MODE"
    text = var.auth_mode
  }

  # Feature flags
  plain_text_binding {
    name = "AUDIT_LOG_ENABLED"
    text = tostring(var.audit_log_enabled)
  }

  plain_text_binding {
    name = "USAGE_LIMITS_ENABLED"
    text = tostring(var.usage_limits_enabled)
  }

  # Stripe billing
  plain_text_binding {
    name = "STRIPE_ENABLED"
    text = tostring(var.stripe_enabled)
  }

  dynamic "plain_text_binding" {
    for_each = var.stripe_enabled && var.stripe_publishable_key != "" ? [1] : []
    content {
      name = "STRIPE_PUBLISHABLE_KEY"
      text = var.stripe_publishable_key
    }
  }

  plain_text_binding {
    name = "ENABLE_AI_CLASSIFICATION"
    text = tostring(var.enable_ai_classification)
  }

  plain_text_binding {
    name = "ENABLE_AI_NSFW_DETECTION"
    text = tostring(var.enable_ai_nsfw_detection)
  }

  plain_text_binding {
    name = "ENABLE_CUSTOM_DOMAINS"
    text = tostring(var.enable_custom_domains)
  }

  # Custom domains configuration (only if enabled)
  dynamic "plain_text_binding" {
    for_each = var.enable_custom_domains && var.custom_domain_fallback_cname != "" ? [1] : []
    content {
      name = "CUSTOM_DOMAIN_FALLBACK_CNAME"
      text = var.custom_domain_fallback_cname
    }
  }

  # Cloudflare Zone ID for custom domains (not sensitive, just an ID)
  dynamic "plain_text_binding" {
    for_each = var.enable_custom_domains && var.cloudflare_zone_id != "" ? [1] : []
    content {
      name = "CLOUDFLARE_ZONE_ID"
      text = var.cloudflare_zone_id
    }
  }

  # Auth configuration (only if Access is enabled)
  dynamic "plain_text_binding" {
    for_each = var.cf_access_aud != "" ? [1] : []
    content {
      name = "CF_ACCESS_AUD"
      text = var.cf_access_aud
    }
  }

  dynamic "plain_text_binding" {
    for_each = var.cf_access_certs_url != "" ? [1] : []
    content {
      name = "CF_ACCESS_CERTS_URL"
      text = var.cf_access_certs_url
    }
  }

  # Turnstile (only if configured)
  dynamic "plain_text_binding" {
    for_each = var.turnstile_site_key != "" ? [1] : []
    content {
      name = "TURNSTILE_SITE_KEY"
      text = var.turnstile_site_key
    }
  }

  # R2 custom domain for image resizing (only if configured)
  dynamic "plain_text_binding" {
    for_each = var.r2_custom_domain != null && var.r2_custom_domain != "" ? [1] : []
    content {
      name = "R2_CUSTOM_DOMAIN"
      text = var.r2_custom_domain
    }
  }

  # Secret bindings
  secret_text_binding {
    name = "API_HASH_SECRET"
    text = var.api_hash_secret
  }

  secret_text_binding {
    name = "UPLOAD_TOKEN_SECRET"
    text = var.upload_token_secret
  }

  dynamic "secret_text_binding" {
    for_each = var.backup_encryption_key != "" ? [1] : []
    content {
      name = "BACKUP_ENCRYPTION_KEY"
      text = var.backup_encryption_key
    }
  }

  dynamic "secret_text_binding" {
    for_each = var.turnstile_secret_key != "" ? [1] : []
    content {
      name = "TURNSTILE_SECRET_KEY"
      text = var.turnstile_secret_key
    }
  }

  # Auth.js secrets (only if auth_mode is authjs)
  dynamic "secret_text_binding" {
    for_each = var.auth_mode == "authjs" && var.auth_secret != "" ? [1] : []
    content {
      name = "AUTH_SECRET"
      text = var.auth_secret
    }
  }

  dynamic "secret_text_binding" {
    for_each = var.auth_mode == "authjs" && var.github_oauth_client_id != "" && var.github_oauth_client_secret != "" ? [1] : []
    content {
      name = "GITHUB_OAUTH_CLIENT_SECRET"
      text = var.github_oauth_client_secret
    }
  }

  dynamic "plain_text_binding" {
    for_each = var.auth_mode == "authjs" && var.github_oauth_client_id != "" ? [1] : []
    content {
      name = "GITHUB_OAUTH_CLIENT_ID"
      text = var.github_oauth_client_id
    }
  }

  dynamic "secret_text_binding" {
    for_each = var.auth_mode == "authjs" && var.google_oauth_client_id != "" && var.google_oauth_client_secret != "" ? [1] : []
    content {
      name = "GOOGLE_OAUTH_CLIENT_SECRET"
      text = var.google_oauth_client_secret
    }
  }

  dynamic "plain_text_binding" {
    for_each = var.auth_mode == "authjs" && var.google_oauth_client_id != "" ? [1] : []
    content {
      name = "GOOGLE_OAUTH_CLIENT_ID"
      text = var.google_oauth_client_id
    }
  }

  dynamic "secret_text_binding" {
    for_each = var.auth_mode == "authjs" && var.microsoft_oauth_client_id != "" && var.microsoft_oauth_client_secret != "" ? [1] : []
    content {
      name = "MICROSOFT_OAUTH_CLIENT_SECRET"
      text = var.microsoft_oauth_client_secret
    }
  }

  dynamic "plain_text_binding" {
    for_each = var.auth_mode == "authjs" && var.microsoft_oauth_client_id != "" ? [1] : []
    content {
      name = "MICROSOFT_OAUTH_CLIENT_ID"
      text = var.microsoft_oauth_client_id
    }
  }

  # Cloudflare API token for custom domains (secret)
  dynamic "secret_text_binding" {
    for_each = var.enable_custom_domains && var.cloudflare_api_token != "" ? [1] : []
    content {
      name = "CLOUDFLARE_API_TOKEN"
      text = var.cloudflare_api_token
    }
  }

  # Stripe secret keys
  dynamic "secret_text_binding" {
    for_each = var.stripe_enabled && var.stripe_secret_key != "" ? [1] : []
    content {
      name = "STRIPE_SECRET_KEY"
      text = var.stripe_secret_key
    }
  }

  dynamic "secret_text_binding" {
    for_each = var.stripe_enabled && var.stripe_webhook_secret != "" ? [1] : []
    content {
      name = "STRIPE_WEBHOOK_SECRET"
      text = var.stripe_webhook_secret
    }
  }

  # Lifecycle: Ignore content changes (managed by Wrangler)
  lifecycle {
    ignore_changes = [
      content,
      plain_text_binding,
      secret_text_binding,
      queue_binding,
    ]
  }
}

# Worker custom domain routes (if enabled)
# Routes for api.domain.com and cdn.domain.com
# The Workers script will also be accessible at {script-name}.{account-subdomain}.workers.dev

resource "cloudflare_workers_route" "domains" {
  for_each = var.enable_worker_routes ? toset(var.custom_domains) : []

  zone_id     = var.zone_id
  pattern     = "${each.value}/*"
  script_name = cloudflare_workers_script.api.name
}

# Fallback origin route for Cloudflare for SaaS custom domains
resource "cloudflare_workers_route" "custom_domain_fallback" {
  count = var.enable_custom_domains && var.custom_domain_fallback_cname != "" ? 1 : 0

  zone_id     = var.zone_id
  pattern     = "${var.custom_domain_fallback_cname}/*"
  script_name = cloudflare_workers_script.api.name
}

# Wildcard route to catch all custom hostname traffic (for Cloudflare for SaaS)
resource "cloudflare_workers_route" "custom_hostnames_wildcard" {
  count = var.enable_custom_domains ? 1 : 0

  zone_id     = var.zone_id
  pattern     = "*/*"
  script_name = cloudflare_workers_script.api.name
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
