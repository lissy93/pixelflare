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
