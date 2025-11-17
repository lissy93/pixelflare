# ============================================================================
# Storage Module - R2, D1, KV, and Queues
# ============================================================================

# R2 Bucket for image storage
resource "cloudflare_r2_bucket" "images" {
  account_id = var.account_id
  name       = "${var.name_prefix}-${var.r2_bucket_name}"
  location   = var.r2_location
}

# D1 Database for metadata
resource "cloudflare_d1_database" "main" {
  account_id = var.account_id
  name       = "${var.name_prefix}-${var.d1_database_name}"
}

# KV Namespace for caching
resource "cloudflare_workers_kv_namespace" "cache" {
  account_id = var.account_id
  title      = "${var.name_prefix}-${var.kv_namespace_name}"
}

# Queue for variant generation (optional)
resource "cloudflare_queue" "variants" {
  count = var.enable_queues ? 1 : 0

  account_id = var.account_id
  name       = "${var.name_prefix}-variant-queue"
}
