variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "team_domain" {
  description = "Cloudflare Access team domain (e.g., 'as93' for as93.cloudflareaccess.com)"
  type        = string
}

variable "app_domain" {
  description = "Domain for the frontend application (subdomain mode: app.example.com, gateway mode: example.com)"
  type        = string
}

variable "api_domain" {
  description = "Domain for the API"
  type        = string
}

variable "use_gateway" {
  description = "Whether gateway mode is enabled (path-based routing on single domain)"
  type        = bool
  default     = false
}

variable "project_name" {
  description = "Project name for resource naming"
  type        = string
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "session_duration" {
  description = "Access session duration"
  type        = string
  default     = "24h"
}

variable "github_oauth" {
  description = "GitHub OAuth configuration"
  type = object({
    client_id     = string
    client_secret = string
  })
  default   = null
  sensitive = true
}

variable "allowed_emails" {
  description = "List of allowed email addresses"
  type        = list(string)
  default     = []
}

variable "allowed_email_domains" {
  description = "List of allowed email domains"
  type        = list(string)
  default     = []
}
