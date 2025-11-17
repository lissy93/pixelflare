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

variable "github_oauth" {
  type = object({
    client_id     = string
    client_secret = string
  })
  sensitive = true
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
