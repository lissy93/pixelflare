output "app_aud_tag" {
  description = "Audience tag for the frontend Access application"
  value       = cloudflare_zero_trust_access_application.app.aud
}

output "api_aud_tag" {
  description = "Audience tag for the API Access application"
  value       = cloudflare_zero_trust_access_application.api.aud
}

output "certs_url" {
  description = "URL to fetch Cloudflare Access public keys"
  value       = "https://${var.account_id}.cloudflareaccess.com/cdn-cgi/access/certs"
}

output "app_application_id" {
  description = "ID of the frontend Access application"
  value       = cloudflare_zero_trust_access_application.app.id
}

output "api_application_id" {
  description = "ID of the API Access application"
  value       = cloudflare_zero_trust_access_application.api.id
}

output "github_callback_url" {
  description = "GitHub OAuth callback URL"
  value       = "https://${var.account_id}.cloudflareaccess.com/cdn-cgi/access/callback"
}
