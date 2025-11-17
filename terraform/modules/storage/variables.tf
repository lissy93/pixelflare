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
  description = "R2 bucket location hint"
  type        = string
  default     = "WNAM" # Western North America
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
