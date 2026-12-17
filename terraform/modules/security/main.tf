# ============================================================================
# Security Module - WAF Rules and Security Configuration
# ============================================================================

# ============================================================================
# R2 Bucket Protection WAF Rule
# ============================================================================
#
# Restricts direct access to the R2 custom domain, allowing only requests
# from Cloudflare's Image Resizing service (cf.image fetch subrequests).
#
# When a Worker makes a fetch() with cf.image options, Cloudflare's edge
# adds "image-resizing" to the Via header before fetching from the origin.
# This rule blocks any request to the R2 domain that doesn't have this header.
#
# Result:
# - Direct browser/curl access to r2.example.com → BLOCKED
# - Worker fetch with cf.image to r2.example.com → ALLOWED
# ============================================================================

resource "cloudflare_ruleset" "r2_protection" {
  count = var.enable_r2_protection && var.r2_custom_domain != "" ? 1 : 0

  zone_id     = var.zone_id
  name        = "R2 Bucket Protection"
  description = "Block direct access to R2 bucket, allow only Image Resizing"
  kind        = "zone"
  phase       = "http_request_firewall_custom"

  rules = [{
    action      = "block"
    description = "Block direct R2 access (allow only Cloudflare Image Resizing)"
    expression  = "(http.host eq \"${var.r2_custom_domain}\") and not any(http.request.headers[\"via\"][*] contains \"image-resizing\")"
    enabled     = true
  }]
}
