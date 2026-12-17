# ============================================================================
# Cloudflare Access Module
# ============================================================================

# GitHub Identity Provider
resource "cloudflare_zero_trust_access_identity_provider" "github" {
  count = var.github_oauth != null ? 1 : 0

  account_id = var.account_id
  name       = "${var.project_name}-github-${var.environment}"
  type       = "github"

  config = {
    client_id     = var.github_oauth.client_id
    client_secret = var.github_oauth.client_secret
  }
}

# Access Application for Frontend App
# In gateway mode, protects domain.com/app/* using path-based routing
# In subdomain mode, protects app.domain.com
resource "cloudflare_zero_trust_access_application" "app" {
  account_id                = var.account_id
  name                      = "${var.project_name}-app-${var.environment}"
  domain                    = var.use_gateway ? "${var.app_domain}/app*" : var.app_domain
  type                      = "self_hosted"
  session_duration          = var.session_duration
  auto_redirect_to_identity = true

  # Allow the app to make API calls
  cors_headers = {
    allowed_methods = [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
      "HEAD"
    ]
    allowed_origins   = ["https://${var.app_domain}"]
    allow_credentials = true
    max_age           = 86400
  }

  # Provider v5 policies are account level, the app attaches them in order
  policies = concat(
    var.github_oauth != null ? [{ id = cloudflare_zero_trust_access_policy.app_github[0].id, precedence = 1 }] : [],
    length(var.allowed_emails) > 0 ? [{ id = cloudflare_zero_trust_access_policy.app_emails[0].id, precedence = 2 }] : [],
    length(var.allowed_email_domains) > 0 ? [{ id = cloudflare_zero_trust_access_policy.app_domains[0].id, precedence = 3 }] : [],
    [{ id = cloudflare_zero_trust_access_policy.app_everyone.id, precedence = 10 }],
  )
}

# Access Application for API
# DISABLED: API authentication is handled at the Worker level, not via Cloudflare Access
# This prevents cookie domain issues between app.pixelflare.cc and api.pixelflare.cc
# resource "cloudflare_zero_trust_access_application" "api" {
#   account_id       = var.account_id
#   name             = "${var.project_name}-api-${var.environment}"
#   domain           = var.api_domain
#   type             = "self_hosted"
#   session_duration = var.session_duration
#
#   # Skip the Access interstitial page for API calls
#   skip_interstitial = true
#
#   # CORS configuration for API
#   cors_headers {
#     allowed_methods = [
#       "GET",
#       "POST",
#       "PUT",
#       "PATCH",
#       "DELETE",
#       "OPTIONS",
#       "HEAD"
#     ]
#     allowed_origins   = ["https://${var.app_domain}"]
#     allow_credentials = true
#     max_age           = 86400
#   }
# }

# Access Policy - Allow GitHub users for App
resource "cloudflare_zero_trust_access_policy" "app_github" {
  count = var.github_oauth != null ? 1 : 0

  account_id = var.account_id
  name       = "Allow GitHub Users"
  decision   = "allow"

  include = [{ login_method = { id = cloudflare_zero_trust_access_identity_provider.github[0].id } }]
}

# Access Policy - Allow GitHub users for API
# DISABLED: No longer needed since API is not behind Access
# resource "cloudflare_zero_trust_access_policy" "api_github" {
#   count = var.github_oauth != null ? 1 : 0
#
#   account_id     = var.account_id
#   application_id = cloudflare_zero_trust_access_application.api.id
#   name           = "Allow GitHub Users"
#   precedence     = 1
#   decision       = "allow"
#
#   include {
#     login_method = [cloudflare_zero_trust_access_identity_provider.github[0].id]
#   }
# }

# Default Policy - Allow any authenticated user for App
# This is always created to ensure access works
resource "cloudflare_zero_trust_access_policy" "app_everyone" {
  account_id = var.account_id
  name       = "Allow Everyone"
  decision   = "allow"

  include = [{ everyone = {} }]
}

# Default Policy - Allow any authenticated user for API
# DISABLED: No longer needed since API is not behind Access
# resource "cloudflare_zero_trust_access_policy" "api_everyone" {
#   account_id     = var.account_id
#   application_id = cloudflare_zero_trust_access_application.api.id
#   name           = "Allow Everyone"
#   precedence     = 10  # Lower priority than specific rules
#   decision       = "allow"
#
#   include {
#     everyone = true
#   }
# }

# Access Policy - Allow specific emails for App
resource "cloudflare_zero_trust_access_policy" "app_emails" {
  count = length(var.allowed_emails) > 0 ? 1 : 0

  account_id = var.account_id
  name       = "Allow Specific Emails"
  decision   = "allow"

  include = [for email in var.allowed_emails : { email = { email = email } }]
}

# Access Policy - Allow specific emails for API
# DISABLED: No longer needed since API is not behind Access
# resource "cloudflare_zero_trust_access_policy" "api_emails" {
#   count = length(var.allowed_emails) > 0 ? 1 : 0
#
#   account_id     = var.account_id
#   application_id = cloudflare_zero_trust_access_application.api.id
#   name           = "Allow Specific Emails"
#   precedence     = 2
#   decision       = "allow"
#
#   include {
#     email = var.allowed_emails
#   }
# }

# Access Policy - Allow email domains for App
resource "cloudflare_zero_trust_access_policy" "app_domains" {
  count = length(var.allowed_email_domains) > 0 ? 1 : 0

  account_id = var.account_id
  name       = "Allow Email Domains"
  decision   = "allow"

  include = [for domain in var.allowed_email_domains : { email_domain = { domain = domain } }]
}

# Access Policy - Allow email domains for API
# DISABLED: No longer needed since API is not behind Access
# resource "cloudflare_zero_trust_access_policy" "api_domains" {
#   count = length(var.allowed_email_domains) > 0 ? 1 : 0
#
#   account_id     = var.account_id
#   application_id = cloudflare_zero_trust_access_application.api.id
#   name           = "Allow Email Domains"
#   precedence     = 3
#   decision       = "allow"
#
#   include {
#     email_domain = var.allowed_email_domains
#   }
# }
