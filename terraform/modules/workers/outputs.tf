output "worker_script_name" {
  description = "Name of the Worker script"
  value       = cloudflare_workers_script.api.name
}

output "worker_script_id" {
  description = "ID of the Worker script"
  value       = cloudflare_workers_script.api.id
}

output "custom_domains" {
  description = "Custom domains configured for the Worker"
  value       = [for route in cloudflare_workers_route.domains : trimsuffix(route.pattern, "/*")]
}
