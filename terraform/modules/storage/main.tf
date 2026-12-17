# ============================================================================
# Storage Module - R2, D1, KV, and Queues
# ============================================================================

# ============================================================================
# Resource Migrations
# ============================================================================
# When renaming resources, use 'moved' blocks to avoid destroy/recreate

moved {
  from = cloudflare_queue.variants[0]
  to   = cloudflare_queue.image_processing[0]
}

moved {
  from = cloudflare_queue.image_processing[0]
  to   = cloudflare_queue.variant_queue[0]
}

# ============================================================================
# R2 Bucket for Image Storage
# ============================================================================
#
# IMPORTANT: This bucket is accessed EXCLUSIVELY through Workers via bindings.
# Direct public access is NOT enabled and NOT required.
#
# Access model:
#   - Workers access via R2_BUCKET binding (automatic, no credentials needed)
#   - Public CDN access via Worker CDN routes (/{owner}/{album}/{filename})
#   - Private images protected by Worker authentication checks
#   - Upload access via Worker API with signed tokens
#
# No additional bucket configuration required in Cloudflare dashboard.
# ============================================================================

resource "cloudflare_r2_bucket" "images" {
  account_id    = var.account_id
  name          = "${var.name_prefix}-${var.r2_bucket_name}"
  location      = var.r2_location
  storage_class = var.r2_storage_class

  # Holds every uploaded image, a replace would wipe them
  lifecycle {
    prevent_destroy = true
  }
}

# ============================================================================
# R2 Bucket Configuration Notes
# ============================================================================
#
# The following R2 features are available in the dashboard but NOT required:
#
# 1. Public Access: DISABLED (default, recommended)
#    - Keep this OFF - Workers handle all access control
#    - Enabling would bypass authentication for private images
#
# 2. CORS Policy: NOT REQUIRED
#    - Workers set CORS headers dynamically (Access-Control-Allow-Origin: *)
#    - Bucket-level CORS only needed for direct S3 API access (not used)
#
# 3. Custom Domains: OPTIONAL
#    - Can map custom domain directly to bucket (e.g., images.example.com)
#    - Not needed if using Worker CDN routes (cdn.example.com)
#
# 4. Storage Class: "Standard" (default)
#    - Standard: Best for frequently accessed CDN images
#    - InfrequentAccess: For archival/backup images (lower cost, higher latency)
#
# 5. Object Lifecycle Rules: OPTIONAL
#    - Can auto-delete/transition objects after N days
#    - Useful for temporary uploads or old deleted images
#    - Soft-deleted images handled by Worker scheduled cleanup
#
# 6. Event Notifications: NOT CONFIGURED
#    - Can trigger Workers on object create/delete
#    - Not needed for current architecture
#
# ============================================================================

# D1 Database for metadata
resource "cloudflare_d1_database" "main" {
  account_id = var.account_id
  name       = "${var.name_prefix}-${var.d1_database_name}"

  # Matches the live setting, v5 plans an update on every run without it
  read_replication = { mode = "disabled" }

  # Holds all the metadata, a replace would wipe it
  lifecycle {
    prevent_destroy = true
  }
}

# KV Namespace for caching
resource "cloudflare_workers_kv_namespace" "cache" {
  account_id = var.account_id
  title      = "${var.name_prefix}-${var.kv_namespace_name}"
}

# Queue for image processing (variants + AI classification)
resource "cloudflare_queue" "variant_queue" {
  count = var.enable_queues ? 1 : 0

  account_id = var.account_id
  queue_name = "${var.name_prefix}-image-processing-queue"
}

# Queue for S3 backup sync
resource "cloudflare_queue" "backup_queue" {
  count = var.enable_queues ? 1 : 0

  account_id = var.account_id
  queue_name = "${var.name_prefix}-backup-queue"
}

# Queue for custom domain verification
resource "cloudflare_queue" "custom_domain_queue" {
  count = var.enable_queues ? 1 : 0

  account_id = var.account_id
  queue_name = "${var.name_prefix}-custom-domain-queue"
}

# Queue for webhook delivery
resource "cloudflare_queue" "webhook_queue" {
  count = var.enable_queues ? 1 : 0

  account_id = var.account_id
  queue_name = "${var.name_prefix}-webhook-queue"
}

# ============================================================================
# Vectorize Index for AI Image Embeddings (Optional)
# ============================================================================
#
# MANUAL STEP REQUIRED:
# The Terraform provider does not yet support Vectorize resources.
# After terraform apply, you must manually create the Vectorize index using Wrangler:
#
# npx wrangler vectorize create ${var.name_prefix}-image-embeddings \
#   --dimensions=${var.vectorize_dimensions} \
#   --metric=${var.vectorize_metric}
#
# Or use the Cloudflare API:
# curl -X POST "https://api.cloudflare.com/client/v4/accounts/{account_id}/vectorize/indexes" \
#   -H "Authorization: Bearer {api_token}" \
#   -H "Content-Type: application/json" \
#   --data '{
#     "name": "${var.name_prefix}-image-embeddings",
#     "description": "Semantic search for images via caption embeddings",
#     "config": {
#       "dimensions": ${var.vectorize_dimensions},
#       "metric": "${var.vectorize_metric}"
#     }
#   }'
#
# Default configuration:
# - Dimensions: 768 (matches @cf/baai/bge-base-en-v1.5 embeddings)
# - Metric: cosine (for semantic similarity)
#
# ============================================================================

# ============================================================================
# R2 Custom Domain for Image Resizing
# ============================================================================
#
# Required for Cloudflare Image Resizing to work with R2-stored images.
# The Worker fetches images from this public URL with cf.image options,
# which triggers on-the-fly image transformation at the edge.
#
# Example: https://r2.pixelflare.cc/owner/album/image.jpg
#
# MANUAL STEP REQUIRED:
# The Terraform provider does not yet support R2 custom domains.
# After terraform apply, you must manually configure this in the dashboard:
#
# 1. Go to R2 → ${cloudflare_r2_bucket.images.name} → Settings → Custom Domains
# 2. Click "Connect Domain" and enter: ${var.r2_custom_domain}
# 3. The DNS record will be automatically created
#
# Alternatively, use the Cloudflare API:
# curl -X POST "https://api.cloudflare.com/client/v4/accounts/{account_id}/r2/buckets/{bucket_name}/custom_domains" \
#   -H "Authorization: Bearer {api_token}" \
#   -H "Content-Type: application/json" \
#   --data '{"domain":"${var.r2_custom_domain}","zone_id":"${var.zone_id}"}'
#
# ============================================================================

# Output the manual configuration instructions
locals {
  r2_custom_domain_instructions = var.r2_custom_domain != "" && var.zone_id != "" ? join("\n", [
    "Manual Step Required: Configure R2 Custom Domain",
    "See, docs/manual-steps.md for details.",
  ]) : ""
}
