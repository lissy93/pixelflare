# ============================================================================
# Gateway Module - Routes all traffic through a single domain
# ============================================================================

resource "cloudflare_workers_script" "gateway" {
  account_id = var.account_id
  name       = "${var.name_prefix}-gateway"

  # Placeholder content - will be replaced by Wrangler deploy
  content = <<-EOT
    export default {
      async fetch(request, env) {
        return new Response('Deploy via Wrangler', { status: 503 });
      }
    }
  EOT

  compatibility_date  = var.compatibility_date
  compatibility_flags = var.compatibility_flags
  module              = true

  # Service binding to API Worker
  service_binding {
    name    = "API_WORKER"
    service = var.api_worker_name
  }

  # Environment variables
  plain_text_binding {
    name = "FRONTEND_HOST"
    text = var.frontend_host
  }

  plain_text_binding {
    name = "DOCS_HOST"
    text = var.docs_host
  }

  plain_text_binding {
    name = "ENVIRONMENT"
    text = var.environment
  }

  lifecycle {
    ignore_changes = [
      content,
      plain_text_binding,
      service_binding,
    ]
  }
}

# Route all traffic on the main domain through the gateway
resource "cloudflare_workers_route" "gateway" {
  zone_id     = var.zone_id
  pattern     = "${var.domain}/*"
  script_name = cloudflare_workers_script.gateway.name
}

# Also route the root domain
resource "cloudflare_workers_route" "gateway_root" {
  zone_id     = var.zone_id
  pattern     = var.domain
  script_name = cloudflare_workers_script.gateway.name
}

# DNS record for apex domain (required for Workers route to function)
# Uses a dummy A record pointing to 192.0.2.1 (RFC 5737 TEST-NET-1)
resource "cloudflare_record" "apex" {
  zone_id = var.zone_id
  name    = "@"
  content = "192.0.2.1"
  type    = "A"
  proxied = true
  ttl     = 1 # Auto TTL when proxied
  comment = "Apex domain for gateway worker"
}
