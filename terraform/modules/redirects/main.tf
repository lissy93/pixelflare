# ============================================================================
# Redirects Module - Redirect old subdomains to new path-based URLs
# ============================================================================

# Redirect rule for subdomains to path-based routing
resource "cloudflare_ruleset" "subdomain_redirects" {
  count       = var.enable_redirects ? 1 : 0
  zone_id     = var.zone_id
  name        = "Subdomain to Path Redirects"
  description = "Redirect old subdomains to new path-based URLs"
  kind        = "zone"
  phase       = "http_request_dynamic_redirect"

  rules = [
    # app.domain.com/* -> domain.com/app/*
    {
      action      = "redirect"
      description = "Redirect app subdomain to /app path"
      expression  = "(http.host eq \"${var.app_subdomain}.${var.domain}\")"
      enabled     = true

      action_parameters = {
        from_value = {
          status_code = 301
          target_url = {
            expression = "concat(\"https://${var.domain}/app\", http.request.uri.path, http.request.uri.query)"
          }
          preserve_query_string = false
        }
      }
    },

    # api.domain.com/* -> domain.com/api/*
    {
      action      = "redirect"
      description = "Redirect api subdomain to /api path"
      expression  = "(http.host eq \"${var.api_subdomain}.${var.domain}\")"
      enabled     = true

      action_parameters = {
        from_value = {
          status_code = 301
          target_url = {
            expression = "concat(\"https://${var.domain}/api\", http.request.uri.path, http.request.uri.query)"
          }
          preserve_query_string = false
        }
      }
    },

    # cdn.domain.com/{user}/{album}/{file} -> domain.com/{user}/{album}/{file}
    {
      action      = "redirect"
      description = "Redirect cdn subdomain to root path"
      expression  = "(http.host eq \"${var.cdn_subdomain}.${var.domain}\")"
      enabled     = true

      action_parameters = {
        from_value = {
          status_code = 301
          target_url = {
            expression = "concat(\"https://${var.domain}\", http.request.uri.path, http.request.uri.query)"
          }
          preserve_query_string = false
        }
      }
    },
  ]
}
