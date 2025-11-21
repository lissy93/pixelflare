# ============================================================================
# Security Module Outputs
# ============================================================================

output "r2_protection_ruleset_id" {
  description = "ID of the R2 protection WAF ruleset"
  value       = var.enable_r2_protection && var.r2_custom_domain != "" ? cloudflare_ruleset.r2_protection[0].id : null
}
