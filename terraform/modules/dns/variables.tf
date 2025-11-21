variable "zone_id" {
  description = "Cloudflare zone ID"
  type        = string
}

variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "domain" {
  description = "Base domain"
  type        = string
}

variable "subdomains" {
  description = "Subdomain configuration"
  type = object({
    app = string
    api = string
    cdn = string
  })
}

variable "worker_script_name" {
  description = "Name of the Worker script for routing"
  type        = string
}

variable "app_target" {
  description = "CNAME target for app subdomain (e.g., Cloudflare Pages URL). Leave empty if app is on Workers."
  type        = string
  default     = ""
}

variable "additional_records" {
  description = "Additional DNS records to create"
  type = map(object({
    name    = string
    type    = string
    content = string
    proxied = optional(bool, true)
    ttl     = optional(number, 1)
  }))
  default = {}
}

variable "skip_cdn_dns_record" {
  description = "Skip creating CDN DNS record (set to true if R2 custom domain creates it)"
  type        = bool
  default     = false
}
