output "gateway_worker_name" {
  description = "Name of the gateway worker"
  value       = cloudflare_workers_script.gateway.script_name
}

output "gateway_route_pattern" {
  description = "Route pattern for the gateway"
  value       = cloudflare_workers_route.gateway.pattern
}
