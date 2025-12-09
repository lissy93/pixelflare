variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone ID"
  type        = string
}

variable "name_prefix" {
  description = "Prefix for resource names"
  type        = string
}

variable "domain" {
  description = "Main domain for gateway routing (e.g., pixelflare.cc)"
  type        = string
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "api_worker_name" {
  description = "Name of the API worker for service binding"
  type        = string
}

variable "frontend_host" {
  description = "Frontend Pages hostname (e.g., pixflare-frontend.pages.dev)"
  type        = string
}

variable "docs_host" {
  description = "Docs Pages hostname (e.g., pixflare-docs.pages.dev)"
  type        = string
}

variable "compatibility_date" {
  description = "Worker compatibility date"
  type        = string
  default     = "2024-11-01"
}

variable "compatibility_flags" {
  description = "Worker compatibility flags"
  type        = list(string)
  default     = []
}
