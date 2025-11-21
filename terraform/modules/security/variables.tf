# ============================================================================
# Security Module Variables
# ============================================================================

variable "zone_id" {
  description = "Cloudflare Zone ID"
  type        = string
}

variable "r2_custom_domain" {
  description = "R2 custom domain to protect (e.g., r2.example.com)"
  type        = string
  default     = ""
}

variable "enable_r2_protection" {
  description = "Enable WAF rule to block direct R2 bucket access"
  type        = bool
  default     = true
}
