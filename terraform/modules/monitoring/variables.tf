# ============================================================================
# Monitoring Module - Input Variables
# ============================================================================

variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone ID for the main domain"
  type        = string
}

variable "name_prefix" {
  description = "Prefix for resource names (e.g., 'pixflare-production')"
  type        = string
}

variable "api_domain" {
  description = "Full API domain for health checks (e.g., 'api.example.com' or 'example.com/api')"
  type        = string
}

# ============================================================================
# Feature Flags
# ============================================================================

variable "enable_health_checks" {
  description = "Enable Cloudflare Health Checks for API endpoint monitoring"
  type        = bool
  default     = true
}

variable "enable_notifications" {
  description = "Enable notification policies (requires notification destinations configured)"
  type        = bool
  default     = true
}

# Note: Workers usage, billing, and SSL alerts are not reliably available via Terraform
# Configure these manually in Cloudflare dashboard if needed

# ============================================================================
# Health Check Configuration
# ============================================================================

variable "health_check_regions" {
  description = "Cloudflare regions to run health checks from"
  type        = list(string)
  default = [
    "WNAM", # Western North America
    "ENAM", # Eastern North America
    "WEU",  # Western Europe
    "EEU",  # Eastern Europe
    "SEAS", # South East Asia
    "OC",   # Oceania
  ]
}

# ============================================================================
# Notification Destinations
# ============================================================================

variable "notification_emails" {
  description = "List of Cloudflare notification email integration IDs (create via Cloudflare dashboard or API)"
  type        = list(string)
  default     = []
  # Example: ["1a2b3c4d5e6f7g8h9i0j", "2b3c4d5e6f7g8h9i0j1k"]
  # To get email integration IDs, use:
  # curl -X GET "https://api.cloudflare.com/client/v4/accounts/{account_id}/alerting/v3/destinations/email" \
  #      -H "Authorization: Bearer {api_token}"
}

variable "notification_webhook_ids" {
  description = "List of Cloudflare notification webhook integration IDs for critical alerts"
  type        = list(string)
  default     = []
  # Example: ["webhook_abc123", "webhook_def456"]
  # Webhooks can be sent to Slack, Discord, PagerDuty, or custom endpoints
}

variable "pagerduty_integration_ids" {
  description = "List of PagerDuty integration IDs for critical incidents"
  type        = list(string)
  default     = []
}

# Note: Billing alert thresholds and products must be configured in Cloudflare dashboard
# Terraform creates the notification policy, but specific triggers are set via the UI
