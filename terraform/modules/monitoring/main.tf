# ============================================================================
# Pixelflare CDN - Monitoring & Notifications Module
# ============================================================================
# This module configures Cloudflare Notifications for critical events:
# - Health Check failures (API/Worker downtime)
# - Workers usage spikes (CPU, request count)
# - Billing threshold alerts
# - Custom domain verification failures (if enabled)
# ============================================================================

# ============================================================================
# Local Variables
# ============================================================================

locals {
  # Filter out empty strings from destination lists
  valid_emails    = [for id in var.notification_emails : id if id != ""]
  valid_webhooks  = [for id in var.notification_webhook_ids : id if id != ""]
  valid_pagerduty = [for id in var.pagerduty_integration_ids : id if id != ""]

  # Check if at least one valid notification destination is configured
  has_destinations = (
    length(local.valid_emails) > 0 ||
    length(local.valid_webhooks) > 0 ||
    length(local.valid_pagerduty) > 0
  )
}

# ============================================================================
# Health Check - Monitor Worker Status Endpoint
# ============================================================================

# Create health check for API status endpoint
resource "cloudflare_healthcheck" "api_status" {
  count = var.enable_health_checks ? 1 : 0

  zone_id     = var.zone_id
  name        = "${var.name_prefix}-api-health"
  address     = "https://${var.api_domain}/v1/status"
  description = "Monitors Pixelflare API health endpoint"

  # Check every 60 seconds
  check_regions = var.health_check_regions
  type          = "HTTPS"
  port          = 443
  method        = "GET"
  timeout       = 10
  retries       = 2
  interval      = 60

  # Expect 200 status code
  expected_codes = ["200"]

  # Check response body contains expected status
  expected_body = "\"status\":"

  # Follow redirects
  follow_redirects = false

  # Alert on 3 consecutive failures
  consecutive_fails     = 3
  consecutive_successes = 2

  # Headers for the health check
  header {
    header = "User-Agent"
    values = ["Pixelflare-HealthCheck/1.0"]
  }
}

# ============================================================================
# Notification Policies - Health Check Alerts
# ============================================================================

# Health check failure notification
resource "cloudflare_notification_policy" "health_check_failure" {
  count = var.enable_health_checks && var.enable_notifications && local.has_destinations ? 1 : 0

  account_id  = var.account_id
  name        = "${var.name_prefix}-health-check-failure"
  description = "Alert when Pixelflare API health check fails"
  enabled     = true
  alert_type  = "health_check_status_notification"

  # Email notifications
  dynamic "email_integration" {
    for_each = local.valid_emails
    content {
      id = email_integration.value
    }
  }

  # Webhook notifications (if configured)
  dynamic "webhooks_integration" {
    for_each = local.valid_webhooks
    content {
      id = webhooks_integration.value
    }
  }

  # PagerDuty integration (if configured)
  dynamic "pagerduty_integration" {
    for_each = local.valid_pagerduty
    content {
      id = pagerduty_integration.value
    }
  }

  # Filter to specific health check
  filters {
    health_check_id = var.enable_health_checks ? [cloudflare_healthcheck.api_status[0].id] : []
    status          = ["Unhealthy"]
  }
}

# Health check recovery notification
resource "cloudflare_notification_policy" "health_check_recovery" {
  count = var.enable_health_checks && var.enable_notifications && local.has_destinations ? 1 : 0

  account_id  = var.account_id
  name        = "${var.name_prefix}-health-check-recovery"
  description = "Alert when Pixelflare API health check recovers"
  enabled     = true
  alert_type  = "health_check_status_notification"

  # Email notifications
  dynamic "email_integration" {
    for_each = local.valid_emails
    content {
      id = email_integration.value
    }
  }

  # Webhook notifications (if configured)
  dynamic "webhooks_integration" {
    for_each = local.valid_webhooks
    content {
      id = webhooks_integration.value
    }
  }

  # Filter to recovery status
  filters {
    health_check_id = var.enable_health_checks ? [cloudflare_healthcheck.api_status[0].id] : []
    status          = ["Healthy"]
  }
}

# ============================================================================
# Workers & Account Alerts
# ============================================================================

# Note: Workers-specific alerts (CPU spikes, weekly summaries) are not reliably
# available across all Cloudflare plans via Terraform. Configure these manually
# in the Cloudflare dashboard if needed:
# https://dash.cloudflare.com/?to=/:account/notifications/configure

# ============================================================================
# Billing Threshold Alerts
# ============================================================================

# Note: Billing alerts require filters that aren't well-supported in Terraform
# Configure billing alerts manually in Cloudflare dashboard:
# https://dash.cloudflare.com/?to=/:account/notifications/configure

# ============================================================================
# SSL/TLS Certificate Events
# ============================================================================

# Note: SSL alerts have recipient compatibility issues with some destination types
# Configure SSL expiration alerts manually in Cloudflare dashboard if needed:
# https://dash.cloudflare.com/?to=/:account/notifications/configure
