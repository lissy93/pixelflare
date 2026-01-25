# ============================================================================
# Monitoring Module - Outputs
# ============================================================================

output "health_check_id" {
  description = "ID of the API health check"
  value       = var.enable_health_checks ? cloudflare_healthcheck.api_status[0].id : null
}

output "health_check_url" {
  description = "URL being monitored by the health check"
  value       = var.enable_health_checks ? cloudflare_healthcheck.api_status[0].address : null
}

output "notification_policy_ids" {
  description = "Map of notification policy IDs"
  value = {
    health_check_failure  = var.enable_health_checks && var.enable_notifications && local.has_destinations ? cloudflare_notification_policy.health_check_failure[0].id : null
    health_check_recovery = var.enable_health_checks && var.enable_notifications && local.has_destinations ? cloudflare_notification_policy.health_check_recovery[0].id : null
  }
}

output "monitoring_dashboard_url" {
  description = "URL to Cloudflare dashboard for monitoring"
  value       = "https://dash.cloudflare.com/?to=/:account/notifications"
}
