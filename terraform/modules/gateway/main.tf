# ============================================================================
# Gateway Module - Routes all traffic through a single domain
# ============================================================================

resource "cloudflare_workers_script" "gateway" {
  account_id  = var.account_id
  script_name = "${var.name_prefix}-gateway"

  # Placeholder content - will be replaced by Wrangler deploy
  content     = <<-EOT
    export default {
      async fetch(request, env) {
        return new Response('Deploy via Wrangler', { status: 503 });
      }
    }
  EOT
  main_module = "worker.js"

  compatibility_date  = var.compatibility_date
  compatibility_flags = var.compatibility_flags

  bindings = [
    # Service binding to API Worker
    { type = "service", name = "API_WORKER", service = var.api_worker_name },

    # Environment variables
    { type = "plain_text", name = "FRONTEND_HOST", text = var.frontend_host },
    { type = "plain_text", name = "DOCS_HOST", text = var.docs_host },
    { type = "plain_text", name = "ENVIRONMENT", text = var.environment },
  ]

  # Terraform only creates the script so the routes have a target. Wrangler owns
  # its code, bindings and settings after that, and v5 would upload over them
  lifecycle {
    ignore_changes = all
  }
}

# Route all traffic on the main domain through the gateway
resource "cloudflare_workers_route" "gateway" {
  zone_id = var.zone_id
  pattern = "${var.domain}/*"
  script  = cloudflare_workers_script.gateway.script_name
}

# Also route the root domain
resource "cloudflare_workers_route" "gateway_root" {
  zone_id = var.zone_id
  pattern = var.domain
  script  = cloudflare_workers_script.gateway.script_name
}

# Provider v5 renamed cloudflare_record
moved {
  from = cloudflare_record.apex
  to   = cloudflare_dns_record.apex
}

# DNS record for apex domain (required for Workers route to function)
# Uses a dummy A record pointing to 192.0.2.1 (RFC 5737 TEST-NET-1)
resource "cloudflare_dns_record" "apex" {
  zone_id = var.zone_id
  name    = var.domain
  content = "192.0.2.1"
  type    = "A"
  proxied = true
  ttl     = 1 # Auto TTL when proxied
  comment = "Apex domain for gateway worker"
}
