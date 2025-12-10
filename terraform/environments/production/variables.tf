variable "cloudflare_api_token" {
  type      = string
  sensitive = true
}

variable "cloudflare_account_id" {
  type = string
}

variable "domain" {
  type = string
}

variable "auth_secret" {
  description = "Auth.js secret for JWT encryption"
  type        = string
  sensitive   = true
}

variable "github_oauth_client_id" {
  description = "GitHub OAuth Client ID for Auth.js"
  type        = string
}

variable "github_oauth_client_secret" {
  description = "GitHub OAuth Client Secret for Auth.js"
  type        = string
  sensitive   = true
}

variable "allowed_emails" {
  type    = list(string)
  default = []
}

variable "allowed_email_domains" {
  type    = list(string)
  default = []
}

variable "turnstile_site_key" {
  type    = string
  default = ""
}

variable "turnstile_secret_key" {
  type      = string
  default   = ""
  sensitive = true
}
