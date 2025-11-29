variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "name_prefix" {
  description = "Prefix for resource names"
  type        = string
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "r2_bucket_name" {
  description = "Name suffix for R2 bucket"
  type        = string
  default     = "images"
}

variable "r2_location" {
  description = "R2 bucket location hint (WNAM, ENAM, WEUR, EEUR, APAC)"
  type        = string
  default     = "WNAM" # Western North America

  validation {
    condition     = contains(["WNAM", "ENAM", "WEUR", "EEUR", "APAC"], var.r2_location)
    error_message = "R2 location must be one of: WNAM, ENAM, WEUR, EEUR, APAC"
  }
}

variable "r2_storage_class" {
  description = "Default R2 storage class (Standard or InfrequentAccess)"
  type        = string
  default     = "Standard"

  validation {
    condition     = contains(["Standard", "InfrequentAccess"], var.r2_storage_class)
    error_message = "Storage class must be either Standard or InfrequentAccess"
  }
}

variable "d1_database_name" {
  description = "Name suffix for D1 database"
  type        = string
  default     = "db"
}

variable "kv_namespace_name" {
  description = "Name suffix for KV namespace"
  type        = string
  default     = "cache"
}

variable "enable_queues" {
  description = "Enable Cloudflare Queues"
  type        = bool
  default     = true
}

variable "zone_id" {
  description = "Cloudflare zone ID for R2 custom domain"
  type        = string
  default     = ""
}

variable "r2_custom_domain" {
  description = "Custom domain for R2 bucket (e.g., r2.example.com). Required for image resizing."
  type        = string
  default     = ""
}

variable "enable_vectorize" {
  description = "Enable Cloudflare Vectorize for AI image embeddings"
  type        = bool
  default     = true
}

variable "vectorize_dimensions" {
  description = "Dimension size for Vectorize index (must match AI model embedding size)"
  type        = number
  default     = 768 # Matches @cf/baai/bge-base-en-v1.5

  validation {
    condition     = var.vectorize_dimensions > 0 && var.vectorize_dimensions <= 2048
    error_message = "Vectorize dimensions must be between 1 and 2048"
  }
}

variable "vectorize_metric" {
  description = "Distance metric for Vectorize (cosine, euclidean, or dot-product)"
  type        = string
  default     = "cosine"

  validation {
    condition     = contains(["cosine", "euclidean", "dot-product"], var.vectorize_metric)
    error_message = "Vectorize metric must be one of: cosine, euclidean, dot-product"
  }
}
