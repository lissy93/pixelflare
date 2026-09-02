output "project_name" {
  description = "Pages project name"
  value       = cloudflare_pages_project.frontend.name
}

output "subdomain" {
  description = "Pages default subdomain"
  value       = "${cloudflare_pages_project.frontend.name}.pages.dev"
}

output "custom_domain" {
  description = "Custom domain for the Pages project"
  value       = cloudflare_pages_domain.app.domain
}

output "custom_domain_status" {
  description = "Status of the custom domain"
  value       = cloudflare_pages_domain.app.status
}

output "deploy_command" {
  description = "Command to deploy the frontend"
  value       = "npx wrangler pages deploy packages/frontend/.svelte-kit/cloudflare --project-name=${cloudflare_pages_project.frontend.name} --branch=${var.production_branch}"
}
