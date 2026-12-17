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

output "variant_queue_id" {
  description = "Variant processing queue ID (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.variant_queue[0].id : null
}

output "variant_queue_name" {
  description = "Variant processing queue name (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.variant_queue[0].queue_name : null
}

output "backup_queue_id" {
  description = "Backup sync queue ID (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.backup_queue[0].id : null
}

output "backup_queue_name" {
  description = "Backup sync queue name (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.backup_queue[0].queue_name : null
}

output "custom_domain_queue_id" {
  description = "Custom domain verification queue ID (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.custom_domain_queue[0].id : null
}

output "custom_domain_queue_name" {
  description = "Custom domain verification queue name (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.custom_domain_queue[0].queue_name : null
}

output "webhook_queue_id" {
  description = "Webhook delivery queue ID (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.webhook_queue[0].id : null
}

output "webhook_queue_name" {
  description = "Webhook delivery queue name (if enabled)"
  value       = var.enable_queues ? cloudflare_queue.webhook_queue[0].queue_name : null
}

output "vectorize_index_name" {
  description = "Vectorize index name for image embeddings (manual creation required)"
  value       = var.enable_vectorize ? "${var.name_prefix}-image-embeddings" : null
}

output "vectorize_setup_instructions" {
  description = "Instructions for manually creating Vectorize index"
  value = var.enable_vectorize ? join("\n", [
    "Manual Step Required: Create Vectorize Index",
    "",
    "Run this command:",
    "  npx wrangler vectorize create ${var.name_prefix}-image-embeddings --dimensions=${var.vectorize_dimensions} --metric=${var.vectorize_metric}",
    "",
    "Then update wrangler.toml with the index name:",
    "  [[vectorize]]",
    "  binding = \"VECTORIZE\"",
    "  index_name = \"${var.name_prefix}-image-embeddings\"",
  ]) : ""
}

output "r2_custom_domain" {
  description = "R2 custom domain for image resizing"
  value       = var.r2_custom_domain != "" && var.zone_id != "" ? var.r2_custom_domain : null
}

output "r2_custom_domain_instructions" {
  description = "Manual instructions for setting up R2 custom domain"
  value       = local.r2_custom_domain_instructions
}
