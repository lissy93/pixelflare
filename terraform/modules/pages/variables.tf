variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone ID"
  type        = string
}

variable "project_name" {
  description = "Pages project name"
  type        = string
}

variable "production_branch" {
  description = "Git branch for production deployments"
  type        = string
  default     = "main"
}

variable "build_command" {
  description = "Build command for the frontend"
  type        = string
  default     = "pnpm install && pnpm build"
}

variable "destination_dir" {
  description = "Build output directory"
  type        = string
  default     = "packages/frontend/.svelte-kit/cloudflare"
}

variable "root_dir" {
  description = "Root directory for the build"
  type        = string
  default     = "/"
}

variable "app_domain" {
  description = "Full app domain (e.g., app.example.com)"
  type        = string
}

variable "app_subdomain" {
  description = "App subdomain (e.g., app)"
  type        = string
}

variable "api_host" {
  description = "API host for VITE_API_URL environment variable"
  type        = string
}

variable "compatibility_date" {
  description = "Workers compatibility date"
  type        = string
  default     = "2024-11-01"
}

variable "compatibility_flags" {
  description = "Workers compatibility flags"
  type        = list(string)
  default     = []
}
