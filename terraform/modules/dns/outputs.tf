output "app_record_id" {
  description = "ID of the app DNS record"
  value       = length(cloudflare_dns_record.app) > 0 ? cloudflare_dns_record.app[0].id : null
}

output "additional_record_ids" {
  description = "IDs of additional DNS records"
  value       = { for k, v in cloudflare_dns_record.additional : k => v.id }
}
