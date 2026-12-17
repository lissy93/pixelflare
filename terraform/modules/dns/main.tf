# ============================================================================
# DNS Module - DNS Records for Pixelflare
# ============================================================================

# Note: When using Workers Custom Domains, Cloudflare automatically manages
# the DNS records. This module creates additional records if needed.

# Provider v5 renamed cloudflare_record, these carry the existing records over
moved {
  from = cloudflare_record.app
  to   = cloudflare_dns_record.app
}

moved {
  from = cloudflare_record.api
  to   = cloudflare_dns_record.api
}

moved {
  from = cloudflare_record.cdn
  to   = cloudflare_dns_record.cdn
}

moved {
  from = cloudflare_record.additional
  to   = cloudflare_dns_record.additional
}

# App subdomain CNAME (for frontend - e.g., Cloudflare Pages or external hosting)
resource "cloudflare_dns_record" "app" {
  zone_id = var.zone_id
  name    = "${var.subdomains.app}.${var.domain}"
  type    = "CNAME"
  content = var.app_target
  proxied = true
  ttl     = 1 # Auto when proxied

  # Only create if not using Workers for app
  count = var.app_target != "" ? 1 : 0
}

# API subdomain points to the Worker
resource "cloudflare_dns_record" "api" {
  zone_id = var.zone_id
  name    = "${var.subdomains.api}.${var.domain}"
  type    = "AAAA"
  content = "100::" # Dummy IPv6 for proxied Workers
  proxied = true
  ttl     = 1 # Auto when proxied
  comment = "API Worker - managed by Terraform"
}

# CDN subdomain points to the Worker
# Skip if R2 custom domain is using the same subdomain (it auto-creates the DNS record)
resource "cloudflare_dns_record" "cdn" {
  count = var.skip_cdn_dns_record ? 0 : 1

  zone_id = var.zone_id
  name    = "${var.subdomains.cdn}.${var.domain}"
  type    = "AAAA"
  content = "100::" # Dummy IPv6 for proxied Workers
  proxied = true
  ttl     = 1 # Auto when proxied
  comment = "CDN Worker - managed by Terraform"
}

# Additional DNS records (if any)
resource "cloudflare_dns_record" "additional" {
  for_each = var.additional_records

  zone_id = var.zone_id
  name    = "${each.value.name}.${var.domain}"
  type    = each.value.type
  content = each.value.content
  proxied = lookup(each.value, "proxied", true)
  ttl     = lookup(each.value, "ttl", 1)
}
