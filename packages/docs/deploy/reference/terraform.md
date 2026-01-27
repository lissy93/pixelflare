---
title: Terraform Configuration Reference
description: Complete Terraform variable and output reference for Pixelflare deployment
priority: 60
---

# Terraform Configuration Reference

This page provides a complete reference for all Terraform variables and outputs used in Pixelflare's infrastructure configuration.

## Overview

Pixelflare's Terraform configuration deploys a complete image CDN on Cloudflare's infrastructure. The configuration is modular, allowing you to enable or disable features based on your requirements.

## Using This Reference

- **Required variables** must be provided for deployment
- **Optional variables** have sensible defaults and can be customized
- **Outputs** provide important values needed for configuration and deployment
- All secrets are auto-generated if not provided

## Quick Start

Minimum required variables for deployment:

```hcl
cloudflare_account_id = "your-account-id"
cloudflare_api_token  = "your-api-token"
domain                = "example.com"
```

For a complete deployment example, see the [Manual Deployment Guide](/deploy/manual).

---

## Requirements

| Name | Version |
|------|---------|
| <a name="requirement_terraform"></a> [terraform](#requirement\_terraform) | >= 1.5.0 |
| <a name="requirement_cloudflare"></a> [cloudflare](#requirement\_cloudflare) | ~> 4.49 |
| <a name="requirement_random"></a> [random](#requirement\_random) | ~> 3.6 |

## Providers

| Name | Version |
|------|---------|
| <a name="provider_cloudflare"></a> [cloudflare](#provider\_cloudflare) | 4.52.5 |
| <a name="provider_random"></a> [random](#provider\_random) | 3.7.2 |

## Modules

| Name | Source | Version |
|------|--------|---------|
| <a name="module_access"></a> [access](#module\_access) | ./modules/access | n/a |
| <a name="module_dns"></a> [dns](#module\_dns) | ./modules/dns | n/a |
| <a name="module_gateway"></a> [gateway](#module\_gateway) | ./modules/gateway | n/a |
| <a name="module_monitoring"></a> [monitoring](#module\_monitoring) | ./modules/monitoring | n/a |
| <a name="module_pages"></a> [pages](#module\_pages) | ./modules/pages | n/a |
| <a name="module_redirects"></a> [redirects](#module\_redirects) | ./modules/redirects | n/a |
| <a name="module_security"></a> [security](#module\_security) | ./modules/security | n/a |
| <a name="module_storage"></a> [storage](#module\_storage) | ./modules/storage | n/a |
| <a name="module_workers"></a> [workers](#module\_workers) | ./modules/workers | n/a |

## Resources

| Name | Type |
|------|------|
| [random_password.api_hash_secret](https://registry.terraform.io/providers/hashicorp/random/latest/docs/resources/password) | resource |
| [random_password.backup_encryption_key](https://registry.terraform.io/providers/hashicorp/random/latest/docs/resources/password) | resource |
| [random_password.encryption_root_key](https://registry.terraform.io/providers/hashicorp/random/latest/docs/resources/password) | resource |
| [random_password.upload_token_secret](https://registry.terraform.io/providers/hashicorp/random/latest/docs/resources/password) | resource |
| [cloudflare_zone.main](https://registry.terraform.io/providers/cloudflare/cloudflare/latest/docs/data-sources/zone) | data source |

## Inputs

| Name | Description | Type | Default | Required |
|------|-------------|------|---------|:--------:|
| <a name="input_cloudflare_account_id"></a> [cloudflare\_account\_id](#input\_cloudflare\_account\_id) | Cloudflare account ID | `string` | n/a | yes |
| <a name="input_cloudflare_api_token"></a> [cloudflare\_api\_token](#input\_cloudflare\_api\_token) | Cloudflare API token with appropriate permissions | `string` | n/a | yes |
| <a name="input_domain"></a> [domain](#input\_domain) | Base domain for the application (e.g., pixelflare.cc) | `string` | n/a | yes |
| <a name="input_access_team_domain"></a> [access\_team\_domain](#input\_access\_team\_domain) | Cloudflare Access team domain (e.g., 'as93' for as93.cloudflareaccess.com) | `string` | `""` | no |
| <a name="input_ai_batch_size"></a> [ai\_batch\_size](#input\_ai\_batch\_size) | Number of images to process per AI queue batch | `number` | `5` | no |
| <a name="input_ai_image_downscale_width"></a> [ai\_image\_downscale\_width](#input\_ai\_image\_downscale\_width) | Width to downscale images to before AI processing | `number` | `384` | no |
| <a name="input_ai_max_labels"></a> [ai\_max\_labels](#input\_ai\_max\_labels) | Maximum number of labels to store per image | `number` | `10` | no |
| <a name="input_ai_min_classification_score"></a> [ai\_min\_classification\_score](#input\_ai\_min\_classification\_score) | Minimum confidence score for AI classification labels (0.0-1.0) | `number` | `0.3` | no |
| <a name="input_ai_processing_timeout_ms"></a> [ai\_processing\_timeout\_ms](#input\_ai\_processing\_timeout\_ms) | Timeout for AI processing in milliseconds | `number` | `30000` | no |
| <a name="input_allowed_email_domains"></a> [allowed\_email\_domains](#input\_allowed\_email\_domains) | List of email domains allowed to access the application | `list(string)` | `[]` | no |
| <a name="input_allowed_emails"></a> [allowed\_emails](#input\_allowed\_emails) | List of email addresses allowed to access the application (optional, in addition to GitHub) | `list(string)` | `[]` | no |
| <a name="input_allowed_variants"></a> [allowed\_variants](#input\_allowed\_variants) | JSON array of allowed variant presets | `string` | `"[\"w128\",\"w256\",\"w512\",\"w1024\",\"w1536\",\"w2048\",\"thumb\",\"og-image\"]"` | no |
| <a name="input_analytics_aggregation_cron"></a> [analytics\_aggregation\_cron](#input\_analytics\_aggregation\_cron) | Cron schedule for analytics aggregation job (format: 'minute hour day month weekday') | `string` | `"0 2 * * *"` | no |
| <a name="input_analytics_batch_enabled"></a> [analytics\_batch\_enabled](#input\_analytics\_batch\_enabled) | Enable daily batch aggregation from Analytics Engine to D1 (recommended for production). Requires CLOUDFLARE\_ACCOUNT\_ID and CLOUDFLARE\_API\_TOKEN secrets. | `bool` | `true` | no |
| <a name="input_analytics_dataset_name"></a> [analytics\_dataset\_name](#input\_analytics\_dataset\_name) | Name for the Analytics Engine dataset | `string` | `"pixflare_cdn_metrics"` | no |
| <a name="input_analytics_realtime_enabled"></a> [analytics\_realtime\_enabled](#input\_analytics\_realtime\_enabled) | Enable real-time D1 writes for immediate dashboard availability (higher D1 usage). If false, only batch aggregation is used. | `bool` | `true` | no |
| <a name="input_analytics_retention_days"></a> [analytics\_retention\_days](#input\_analytics\_retention\_days) | Number of days to retain analytics data in D1 | `number` | `90` | no |
| <a name="input_api_hash_secret"></a> [api\_hash\_secret](#input\_api\_hash\_secret) | Secret for hashing API keys (auto-generated if not provided) | `string` | `""` | no |
| <a name="input_audit_log_enabled"></a> [audit\_log\_enabled](#input\_audit\_log\_enabled) | Enable audit logging for all resource changes | `bool` | `true` | no |
| <a name="input_auth_mode"></a> [auth\_mode](#input\_auth\_mode) | Authentication mode: 'cloudflare' (Cloudflare Access), 'authjs' (Auth.js), or 'none' (dev only) | `string` | `"cloudflare"` | no |
| <a name="input_auth_secret"></a> [auth\_secret](#input\_auth\_secret) | Auth.js secret for JWT encryption (required when auth\_mode is 'authjs'). Set via TF\_VAR\_auth\_secret or AUTH\_SECRET | `string` | `""` | no |
| <a name="input_backup_encryption_key"></a> [backup\_encryption\_key](#input\_backup\_encryption\_key) | Encryption key for S3 backup credentials (auto-generated if not provided) | `string` | `""` | no |
| <a name="input_backup_sync_cron"></a> [backup\_sync\_cron](#input\_backup\_sync\_cron) | Cron schedule for S3 backup sync job | `string` | `"0 3 * * *"` | no |
| <a name="input_cleanup_cron"></a> [cleanup\_cron](#input\_cleanup\_cron) | Cron schedule for cleanup job (delete old soft-deleted images) | `string` | `"0 1 * * *"` | no |
| <a name="input_cloudflare_api_token_for_custom_domains"></a> [cloudflare\_api\_token\_for\_custom\_domains](#input\_cloudflare\_api\_token\_for\_custom\_domains) | Cloudflare API token for custom domain management (with SSL and Certificates Edit permission) | `string` | `""` | no |
| <a name="input_cloudflare_zone_id_for_custom_domains"></a> [cloudflare\_zone\_id\_for\_custom\_domains](#input\_cloudflare\_zone\_id\_for\_custom\_domains) | Cloudflare Zone ID for custom domain management (optional, can also use main zone) | `string` | `""` | no |
| <a name="input_custom_domain_fallback_subdomain"></a> [custom\_domain\_fallback\_subdomain](#input\_custom\_domain\_fallback\_subdomain) | Subdomain for custom domain fallback origin (e.g., 'fallback' for domains.pixelflare.cc) | `string` | `"fallback"` | no |
| <a name="input_d1_database_name"></a> [d1\_database\_name](#input\_d1\_database\_name) | Name for the D1 database (will be prefixed with project and environment) | `string` | `"db"` | no |
| <a name="input_default_variant"></a> [default\_variant](#input\_default\_variant) | Default variant preset for image URLs | `string` | `"w1024"` | no |
| <a name="input_docs_pages_host"></a> [docs\_pages\_host](#input\_docs\_pages\_host) | Docs Cloudflare Pages hostname (e.g., pixflare-docs.pages.dev) | `string` | `""` | no |
| <a name="input_enable_access"></a> [enable\_access](#input\_enable\_access) | Enable Cloudflare Access authentication | `bool` | `true` | no |
| <a name="input_enable_ai_classification"></a> [enable\_ai\_classification](#input\_enable\_ai\_classification) | Enable AI-powered image classification and tagging (requires Workers AI) | `bool` | `false` | no |
| <a name="input_enable_ai_nsfw_detection"></a> [enable\_ai\_nsfw\_detection](#input\_enable\_ai\_nsfw\_detection) | Enable AI-powered NSFW content detection (requires Workers AI) | `bool` | `false` | no |
| <a name="input_enable_analytics"></a> [enable\_analytics](#input\_enable\_analytics) | Enable Analytics Engine for tracking CDN usage metrics (bandwidth, requests). Free tier: 10M writes/month, 1M queries/month. | `bool` | `true` | no |
| <a name="input_enable_custom_domains"></a> [enable\_custom\_domains](#input\_enable\_custom\_domains) | Enable Cloudflare for SaaS custom domain feature (allows users to serve images from their own domains) | `bool` | `false` | no |
| <a name="input_enable_gateway"></a> [enable\_gateway](#input\_enable\_gateway) | Enable gateway worker for single-domain routing (pixelflare.cc/* instead of subdomains) | `bool` | `true` | no |
| <a name="input_enable_health_checks"></a> [enable\_health\_checks](#input\_enable\_health\_checks) | Enable Cloudflare Health Checks for API endpoint monitoring (checks /v1/status every 60s from multiple regions) | `bool` | `true` | no |
| <a name="input_enable_notifications"></a> [enable\_notifications](#input\_enable\_notifications) | Enable notification policies for alerts (requires notification destinations configured in Cloudflare dashboard) | `bool` | `true` | no |
| <a name="input_enable_queues"></a> [enable\_queues](#input\_enable\_queues) | Enable Cloudflare Queues for async variant generation (requires Workers Paid plan). When disabled, requested variants will serve original images instead. | `bool` | `true` | no |
| <a name="input_enable_r2_protection"></a> [enable\_r2\_protection](#input\_enable\_r2\_protection) | Enable WAF rule to block direct R2 bucket access (only allows Worker/Image Resizing) | `bool` | `true` | no |
| <a name="input_enable_subdomain_redirects"></a> [enable\_subdomain\_redirects](#input\_enable\_subdomain\_redirects) | Enable 301 redirects from old subdomains to new path-based URLs (only applies if enable\_gateway is true) | `bool` | `true` | no |
| <a name="input_enable_vectorize"></a> [enable\_vectorize](#input\_enable\_vectorize) | Enable Cloudflare Vectorize for AI image embeddings and semantic search (requires Workers Paid plan with AI) | `bool` | `false` | no |
| <a name="input_enable_worker_routes"></a> [enable\_worker\_routes](#input\_enable\_worker\_routes) | Configure custom domain routes for Workers (api.domain.com, cdn.domain.com) | `bool` | `true` | no |
| <a name="input_encryption_root_key"></a> [encryption\_root\_key](#input\_encryption\_root\_key) | Root encryption key for wrapping TMKs (auto-generated if not provided) | `string` | `""` | no |
| <a name="input_environment"></a> [environment](#input\_environment) | Environment name (dev, staging, production) | `string` | `"production"` | no |
| <a name="input_frontend_pages_host"></a> [frontend\_pages\_host](#input\_frontend\_pages\_host) | Frontend Cloudflare Pages hostname (e.g., pixflare-frontend.pages.dev) | `string` | `""` | no |
| <a name="input_github_oauth_client_id"></a> [github\_oauth\_client\_id](#input\_github\_oauth\_client\_id) | GitHub OAuth Client ID for Auth.js (optional). Set via TF\_VAR\_github\_oauth\_client\_id or GITHUB\_OAUTH\_CLIENT\_ID | `string` | `""` | no |
| <a name="input_github_oauth_client_secret"></a> [github\_oauth\_client\_secret](#input\_github\_oauth\_client\_secret) | GitHub OAuth Client Secret for Better Auth. Set via .env file | `string` | `""` | no |
| <a name="input_github_sponsors_check_enabled"></a> [github\_sponsors\_check\_enabled](#input\_github\_sponsors\_check\_enabled) | Enable GitHub Sponsors integration for automatic pro plan upgrades | `bool` | `false` | no |
| <a name="input_google_oauth_client_id"></a> [google\_oauth\_client\_id](#input\_google\_oauth\_client\_id) | Google OAuth Client ID for Auth.js (optional). Set via TF\_VAR\_google\_oauth\_client\_id or GOOGLE\_OAUTH\_CLIENT\_ID | `string` | `""` | no |
| <a name="input_google_oauth_client_secret"></a> [google\_oauth\_client\_secret](#input\_google\_oauth\_client\_secret) | Google OAuth Client Secret for Better Auth. Set via .env file | `string` | `""` | no |
| <a name="input_kv_namespace_name"></a> [kv\_namespace\_name](#input\_kv\_namespace\_name) | Name for the KV namespace (will be prefixed with project and environment) | `string` | `"cache"` | no |
| <a name="input_max_upload_bytes"></a> [max\_upload\_bytes](#input\_max\_upload\_bytes) | Maximum upload size in bytes | `number` | `104857600` | no |
| <a name="input_microsoft_oauth_client_id"></a> [microsoft\_oauth\_client\_id](#input\_microsoft\_oauth\_client\_id) | Microsoft Entra ID OAuth Client ID for Auth.js (optional). Set via TF\_VAR\_microsoft\_oauth\_client\_id or MICROSOFT\_OAUTH\_CLIENT\_ID | `string` | `""` | no |
| <a name="input_microsoft_oauth_client_secret"></a> [microsoft\_oauth\_client\_secret](#input\_microsoft\_oauth\_client\_secret) | Microsoft Entra ID OAuth Client Secret for Auth.js. Set via .env file | `string` | `""` | no |
| <a name="input_notification_emails"></a> [notification\_emails](#input\_notification\_emails) | List of Cloudflare notification email integration IDs for alerts. Get IDs from: https://dash.cloudflare.com/?to=/:account/notifications/destinations | `list(string)` | `[]` | no |
| <a name="input_notification_webhook_ids"></a> [notification\_webhook\_ids](#input\_notification\_webhook\_ids) | List of Cloudflare notification webhook integration IDs for critical alerts (Slack, Discord, PagerDuty, custom webhooks) | `list(string)` | `[]` | no |
| <a name="input_pagerduty_integration_ids"></a> [pagerduty\_integration\_ids](#input\_pagerduty\_integration\_ids) | List of PagerDuty integration IDs for critical incidents | `list(string)` | `[]` | no |
| <a name="input_project_name"></a> [project\_name](#input\_project\_name) | Project name used for resource naming | `string` | `"pixflare"` | no |
| <a name="input_r2_bucket_name"></a> [r2\_bucket\_name](#input\_r2\_bucket\_name) | Name for the R2 bucket (will be prefixed with project and environment) | `string` | `"images"` | no |
| <a name="input_r2_subdomain"></a> [r2\_subdomain](#input\_r2\_subdomain) | Subdomain for R2 custom domain (e.g., 'r2' for r2.example.com). Required for image resizing. Must be DIFFERENT from cdn subdomain. | `string` | `"r2"` | no |
| <a name="input_session_duration"></a> [session\_duration](#input\_session\_duration) | Access session duration | `string` | `"24h"` | no |
| <a name="input_soft_delete_retention_days"></a> [soft\_delete\_retention\_days](#input\_soft\_delete\_retention\_days) | Number of days to retain soft-deleted images before permanent deletion | `number` | `30` | no |
| <a name="input_stripe_enabled"></a> [stripe\_enabled](#input\_stripe\_enabled) | Enable Stripe billing and subscriptions | `bool` | `false` | no |
| <a name="input_stripe_publishable_key"></a> [stripe\_publishable\_key](#input\_stripe\_publishable\_key) | Stripe publishable key (safe to expose publicly) | `string` | `""` | no |
| <a name="input_stripe_secret_key"></a> [stripe\_secret\_key](#input\_stripe\_secret\_key) | Stripe secret API key for backend operations | `string` | `""` | no |
| <a name="input_stripe_webhook_secret"></a> [stripe\_webhook\_secret](#input\_stripe\_webhook\_secret) | Stripe webhook signing secret for verifying webhook events | `string` | `""` | no |
| <a name="input_subdomains"></a> [subdomains](#input\_subdomains) | Subdomain configuration | <pre>object({<br/>    app = string<br/>    api = string<br/>    cdn = string<br/>  })</pre> | <pre>{<br/>  "api": "api",<br/>  "app": "app",<br/>  "cdn": "cdn"<br/>}</pre> | no |
| <a name="input_tags"></a> [tags](#input\_tags) | Tags to apply to resources (where supported) | `map(string)` | `{}` | no |
| <a name="input_turnstile_secret_key"></a> [turnstile\_secret\_key](#input\_turnstile\_secret\_key) | Cloudflare Turnstile secret key | `string` | `""` | no |
| <a name="input_turnstile_site_key"></a> [turnstile\_site\_key](#input\_turnstile\_site\_key) | Cloudflare Turnstile site key | `string` | `""` | no |
| <a name="input_upload_token_secret"></a> [upload\_token\_secret](#input\_upload\_token\_secret) | Secret for HMAC signing of upload tokens (auto-generated if not provided) | `string` | `""` | no |
| <a name="input_usage_limits_enabled"></a> [usage\_limits\_enabled](#input\_usage\_limits\_enabled) | Enable per-user upload quotas and usage limits | `bool` | `false` | no |
| <a name="input_worker_script_name"></a> [worker\_script\_name](#input\_worker\_script\_name) | Name for the Worker script | `string` | `"api"` | no |

## Outputs

| Name | Description |
|------|-------------|
| <a name="output_access_enabled"></a> [access\_enabled](#output\_access\_enabled) | Whether Cloudflare Access is enabled |
| <a name="output_api_hash_secret"></a> [api\_hash\_secret](#output\_api\_hash\_secret) | API hash secret (for secure storage) |
| <a name="output_api_url"></a> [api\_url](#output\_api\_url) | API URL |
| <a name="output_app_url"></a> [app\_url](#output\_app\_url) | Frontend application URL |
| <a name="output_backup_encryption_key"></a> [backup\_encryption\_key](#output\_backup\_encryption\_key) | Backup encryption key for S3 credentials (for secure storage) |
| <a name="output_backup_queue_name"></a> [backup\_queue\_name](#output\_backup\_queue\_name) | Name of the backup sync queue |
| <a name="output_cdn_url"></a> [cdn\_url](#output\_cdn\_url) | CDN URL |
| <a name="output_cf_access_aud"></a> [cf\_access\_aud](#output\_cf\_access\_aud) | Cloudflare Access audience tag (for wrangler.toml) |
| <a name="output_cf_access_certs_url"></a> [cf\_access\_certs\_url](#output\_cf\_access\_certs\_url) | Cloudflare Access certificates URL (for wrangler.toml) |
| <a name="output_custom_domain_queue_name"></a> [custom\_domain\_queue\_name](#output\_custom\_domain\_queue\_name) | Name of the custom domain verification queue |
| <a name="output_d1_database_id"></a> [d1\_database\_id](#output\_d1\_database\_id) | ID of the D1 database |
| <a name="output_d1_database_name"></a> [d1\_database\_name](#output\_d1\_database\_name) | Name of the D1 database |
| <a name="output_encryption_root_key"></a> [encryption\_root\_key](#output\_encryption\_root\_key) | Root encryption key for wrapping TMKs (for secure storage) |
| <a name="output_gateway_enabled"></a> [gateway\_enabled](#output\_gateway\_enabled) | Whether the gateway worker is enabled |
| <a name="output_gateway_worker_name"></a> [gateway\_worker\_name](#output\_gateway\_worker\_name) | Name of the gateway worker |
| <a name="output_github_callback_url"></a> [github\_callback\_url](#output\_github\_callback\_url) | GitHub OAuth callback URL (configure in GitHub OAuth App) |
| <a name="output_github_oauth_client_secret"></a> [github\_oauth\_client\_secret](#output\_github\_oauth\_client\_secret) | GitHub OAuth client secret (for secure storage) |
| <a name="output_google_oauth_client_secret"></a> [google\_oauth\_client\_secret](#output\_google\_oauth\_client\_secret) | Google OAuth client secret (for secure storage) |
| <a name="output_kv_namespace_id"></a> [kv\_namespace\_id](#output\_kv\_namespace\_id) | ID of the KV namespace |
| <a name="output_pages_custom_domain"></a> [pages\_custom\_domain](#output\_pages\_custom\_domain) | Custom domain for the Pages project |
| <a name="output_pages_deploy_command"></a> [pages\_deploy\_command](#output\_pages\_deploy\_command) | Command to deploy the frontend |
| <a name="output_pages_project_name"></a> [pages\_project\_name](#output\_pages\_project\_name) | Cloudflare Pages project name |
| <a name="output_pages_subdomain"></a> [pages\_subdomain](#output\_pages\_subdomain) | Cloudflare Pages default subdomain |
| <a name="output_r2_bucket_name"></a> [r2\_bucket\_name](#output\_r2\_bucket\_name) | Name of the R2 bucket |
| <a name="output_r2_custom_domain"></a> [r2\_custom\_domain](#output\_r2\_custom\_domain) | R2 custom domain for image resizing |
| <a name="output_r2_custom_domain_instructions"></a> [r2\_custom\_domain\_instructions](#output\_r2\_custom\_domain\_instructions) | Manual instructions for setting up R2 custom domain (if applicable) |
| <a name="output_turnstile_secret_key"></a> [turnstile\_secret\_key](#output\_turnstile\_secret\_key) | Cloudflare Turnstile secret key (for secure storage) |
| <a name="output_upload_token_secret"></a> [upload\_token\_secret](#output\_upload\_token\_secret) | Upload token secret for HMAC signing (for secure storage) |
| <a name="output_variant_queue_name"></a> [variant\_queue\_name](#output\_variant\_queue\_name) | Name of the variant processing queue |
| <a name="output_vectorize_index_name"></a> [vectorize\_index\_name](#output\_vectorize\_index\_name) | Name of the Vectorize index for AI embeddings (if enabled) |
| <a name="output_vectorize_setup_instructions"></a> [vectorize\_setup\_instructions](#output\_vectorize\_setup\_instructions) | Manual instructions for creating Vectorize index (if applicable) |
| <a name="output_webhook_queue_name"></a> [webhook\_queue\_name](#output\_webhook\_queue\_name) | Name of the webhook delivery queue |
| <a name="output_worker_custom_domains"></a> [worker\_custom\_domains](#output\_worker\_custom\_domains) | Custom domains for the Worker |
| <a name="output_worker_script_name"></a> [worker\_script\_name](#output\_worker\_script\_name) | Name of the Worker script |
| <a name="output_wrangler_config"></a> [wrangler\_config](#output\_wrangler\_config) | Configuration values for wrangler.toml |

---

## Notes

- This documentation is automatically generated from the Terraform configuration using [terraform-docs](https://terraform-docs.io/)
- Sensitive outputs are marked but actual values are never exposed in documentation
- For module-specific documentation, see the individual module directories in `terraform/modules/`
- For deployment examples, see [Manual Deployment Guide](/deploy/manual)