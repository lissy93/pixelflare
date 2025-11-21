variable "zone_id" {
  description = "Cloudflare zone ID"
  type        = string
}

variable "domain" {
  description = "Main domain (e.g., pixelflare.cc)"
  type        = string
}

variable "app_subdomain" {
  description = "App subdomain to redirect from (e.g., 'app')"
  type        = string
  default     = "app"
}

variable "api_subdomain" {
  description = "API subdomain to redirect from (e.g., 'api')"
  type        = string
  default     = "api"
}

variable "cdn_subdomain" {
  description = "CDN subdomain to redirect from (e.g., 'cdn')"
  type        = string
  default     = "cdn"
}

variable "enable_redirects" {
  description = "Enable subdomain redirects"
  type        = bool
  default     = true
}
