output "redirect_ruleset_id" {
  description = "ID of the redirect ruleset"
  value       = var.enable_redirects ? cloudflare_ruleset.subdomain_redirects[0].id : null
}
