output "r2_bucket_id" {
  description = "R2 bucket ID"
  value       = cloudflare_r2_bucket.images.id
}

output "r2_bucket_name" {
  description = "R2 bucket name"
  value       = cloudflare_r2_bucket.images.name
}

output "d1_database_id" {
  description = "D1 database ID"
  value       = cloudflare_d1_database.main.id
}

output "d1_database_name" {
  description = "D1 database name"
  value       = cloudflare_d1_database.main.name
}

output "kv_namespace_id" {
  description = "KV namespace ID"
  value       = cloudflare_workers_kv_namespace.cache.id
}

output "kv_namespace_name" {
  description = "KV namespace title"
  value       = cloudflare_workers_kv_namespace.cache.title
}

output "queue_id" {
  description = "Queue ID (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.variants[0].id : null
}

output "queue_name" {
  description = "Queue name (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.variants[0].name : null
}

output "r2_custom_domain" {
  description = "R2 custom domain for image resizing"
  value       = var.r2_custom_domain != "" && var.zone_id != "" ? var.r2_custom_domain : null
}

output "r2_custom_domain_instructions" {
  description = "Manual instructions for setting up R2 custom domain"
  value       = local.r2_custom_domain_instructions
}
