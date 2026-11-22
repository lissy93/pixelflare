/**
 * Environment Variable Schema
 *
 * This file defines ALL environment variables used across the project
 * All generators, validators, and documentation are derived from this schema
 *
 * See end of file for the exporter helper functions (which get env var by type, category, etc)
 * Also, included a ts interface at the end for reference (but this is js, because easier for CI/CD)
 * And excuse the AI-style comments, but they do actually help, soo yeah
 *
 * @module env-schema
 */

/**
 * This is all environment variables, with details, organized by category
 */
const ENV_SCHEMA = {
  /** ==================== AUTHENTICATION & SECURITY ==================== */
  auth: [
    {
      name: 'CLOUDFLARE_API_TOKEN',
      type: 'string',
      category: 'auth',
      required: true,
      sensitive: true,
      description:
        'Cloudflare API token for Terraform provider authentication and custom hostname management',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'cloudflare_api_token',
      terraformVarAlt: 'cloudflare_api_token_for_custom_domains',
      example: 'your_api_token_here',
      validation: 'Must have Account, Zone, SSL and Certificates permissions for custom domains',
      notes: 'Also passed to Worker as secret for custom domain management',
    },
    {
      name: 'CLOUDFLARE_ACCOUNT_ID',
      type: 'string',
      category: 'auth',
      required: true,
      description: 'Cloudflare account ID for resource creation',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'cloudflare_account_id',
      example: 'your_account_id_here',
      validation: '32-character hex string',
      notes: 'Also needed as Worker secret for analytics batch aggregation',
      issue: {
        severity: 'critical',
        description: 'Must be set as Worker secret for analytics/cache purging',
      },
    },
    {
      name: 'CLOUDFLARE_ZONE_ID',
      type: 'string',
      category: 'auth',
      required: false,
      description: 'Cloudflare zone ID for cache purging and custom hostname management',
      usedIn: ['terraform', 'worker-secret', 'wrangler'],
      terraformVar: 'cloudflare_zone_id_for_custom_domains',
      wranglerVar: 'CLOUDFLARE_ZONE_ID',
      example: 'zone_id_here',
      notes:
        'Required for cache purging and custom domain feature. Terraform passes this to Worker as environment variable.',
    },
    {
      name: 'GITHUB_OAUTH_CLIENT_ID',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      description: 'GitHub OAuth application client ID for Cloudflare Access and Better Auth',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'github_oauth_client_id',
      wranglerVar: 'GITHUB_OAUTH_CLIENT_ID',
      example: 'Iv1.a1b2c3d4e5f6g7h8',
      notes:
        'Used for both Cloudflare Access and Better Auth. Create at https://github.com/settings/developers',
    },
    {
      name: 'GITHUB_OAUTH_CLIENT_SECRET',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      sensitive: true,
      description: 'GitHub OAuth application client secret',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'github_oauth_client_secret',
      example: 'your_github_oauth_secret_here',
      notes: 'Used for both Cloudflare Access and Better Auth',
    },
    {
      name: 'GOOGLE_OAUTH_CLIENT_ID',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      description: 'Google OAuth client ID for Better Auth',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'google_oauth_client_id',
      wranglerVar: 'GOOGLE_OAUTH_CLIENT_ID',
      example: '123456789-abcdefg.apps.googleusercontent.com',
      notes:
        'For Better Auth Google OAuth. Create at https://console.cloud.google.com/apis/credentials',
    },
    {
      name: 'GOOGLE_OAUTH_CLIENT_SECRET',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      sensitive: true,
      description: 'Google OAuth client secret for Better Auth',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'google_oauth_client_secret',
      example: 'GOCSPX-...',
      notes: 'For Better Auth Google OAuth',
    },
    {
      name: 'MICROSOFT_OAUTH_CLIENT_ID',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      description: 'Microsoft Entra ID (Azure AD) OAuth client ID for Auth.js',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'microsoft_oauth_client_id',
      wranglerVar: 'MICROSOFT_OAUTH_CLIENT_ID',
      example: '12345678-1234-1234-1234-123456789012',
      notes:
        'For Auth.js Microsoft OAuth. Create at https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps',
    },
    {
      name: 'MICROSOFT_OAUTH_CLIENT_SECRET',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      sensitive: true,
      description: 'Microsoft Entra ID (Azure AD) OAuth client secret',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'microsoft_oauth_client_secret',
      example: 'your_microsoft_oauth_secret_here',
      notes: 'For Auth.js Microsoft OAuth',
    },
    {
      name: 'ALLOWED_EMAILS',
      type: 'list',
      category: 'auth',
      required: false,
      default: [],
      description: 'Comma-separated list of allowed email addresses for Access',
      usedIn: ['terraform'],
      terraformVar: 'allowed_emails',
      example: 'alice@example.com,bob@example.com',
    },
    {
      name: 'ALLOWED_EMAIL_DOMAINS',
      type: 'list',
      category: 'auth',
      required: false,
      default: [],
      description: 'Comma-separated list of allowed email domains for Access',
      usedIn: ['terraform'],
      terraformVar: 'allowed_email_domains',
      example: 'example.com,company.com',
    },
    {
      name: 'ACCESS_TEAM_DOMAIN',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      description: 'Cloudflare Access team domain (if using existing team)',
      usedIn: ['terraform'],
      terraformVar: 'access_team_domain',
      example: 'myteam',
      notes: 'Leave empty to create new team',
    },
    {
      name: 'AUTH_MODE',
      type: 'string',
      category: 'auth',
      required: false,
      default: 'cloudflare',
      description: 'Authentication mode: none, cloudflare, or authjs',
      usedIn: ['terraform', 'wrangler', 'frontend'],
      terraformVar: 'auth_mode',
      wranglerVar: 'AUTH_MODE',
      example: 'cloudflare',
      validation: 'none | cloudflare | authjs',
      notes:
        'Defaults to cloudflare for backward compatibility. Set to authjs to use Auth.js with GitHub/Google OAuth',
    },
    {
      name: 'AUTH_SECRET',
      type: 'string',
      category: 'auth',
      required: false,
      sensitive: true,
      description: 'Secret key for Auth.js (required when AUTH_MODE=authjs)',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'auth_secret',
      example: 'your-super-secret-random-string-here-min-32-chars',
      validation: 'Long random string (minimum 32 characters)',
      notes: 'Only required when using Auth.js mode. Generate with: openssl rand -base64 32',
    },
    {
      name: 'CF_ACCESS_AUD',
      type: 'string',
      category: 'auth',
      required: false,
      description: 'Cloudflare Access audience tag (generated by Terraform)',
      usedIn: ['wrangler'],
      wranglerVar: 'CF_ACCESS_AUD',
      notes: 'Set to "dev" for no-auth development mode',
    },
    {
      name: 'CF_ACCESS_CERTS_URL',
      type: 'string',
      category: 'auth',
      required: false,
      description: 'Cloudflare Access certificates URL (generated by Terraform)',
      usedIn: ['wrangler'],
      wranglerVar: 'CF_ACCESS_CERTS_URL',
      example: 'https://as93.cloudflareaccess.com/cdn-cgi/access/certs',
    },
    {
      name: 'API_HASH_SECRET',
      type: 'string',
      category: 'auth',
      required: false,
      default: '',
      sensitive: true,
      autoGenerate: true,
      description: 'Secret for hashing API keys (auto-generated if empty)',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'api_hash_secret',
      validation: '64-character random string',
      notes: 'Terraform generates if not provided',
    },
    {
      name: 'UPLOAD_TOKEN_SECRET',
      type: 'string',
      category: 'auth',
      required: false,
      sensitive: true,
      autoGenerate: true,
      description: 'Secret for HMAC signing of upload URLs (auto-generated)',
      usedIn: ['worker-secret'],
      validation: '64-character random string',
      notes: 'Always auto-generated by Terraform',
    },
    {
      name: 'BACKUP_ENCRYPTION_KEY',
      type: 'string',
      category: 'auth',
      required: false,
      sensitive: true,
      autoGenerate: true,
      description: 'AES-256 encryption key for S3 backup credentials (auto-generated)',
      usedIn: ['worker-secret'],
      validation: '64-character random string',
      notes: 'Always auto-generated by Terraform',
    },
    {
      name: 'ENCRYPTION_ROOT_KEY',
      type: 'string',
      category: 'auth',
      required: false,
      sensitive: true,
      autoGenerate: true,
      description: 'Root encryption key for wrapping TMKs (auto-generated)',
      usedIn: ['worker-secret'],
      validation: 'Minimum 32-character random string',
      notes:
        'Required for encryption feature. Auto-generated by Terraform if not provided. If lost, encrypted images cannot be decrypted.',
    },
  ],

  /** ==================== INFRASTRUCTURE ==================== */
  infrastructure: [
    {
      name: 'DOMAIN',
      type: 'string',
      category: 'infrastructure',
      required: true,
      description: 'Root domain for all services (used for Auth.js cookie domain)',
      usedIn: ['terraform', 'api'],
      terraformVar: 'domain',
      example: 'pixelflare.cc',
      validation: 'Must be a valid domain name',
    },
    {
      name: 'FRONTEND_HOST',
      type: 'string',
      category: 'infrastructure',
      required: false,
      description: 'Frontend Pages deployment URL (used for CORS during SSR)',
      usedIn: ['wrangler', 'worker-secret', 'api'],
      example: 'pixflare-production-frontend.pages.dev',
      validation: 'Must be a valid Cloudflare Pages deployment URL',
      notes:
        'Used by API for CORS (SSR requests) and for custom domain profile HTML fetching. If not set, SSR will not work.',
    },
    {
      name: 'PROJECT_NAME',
      type: 'string',
      category: 'infrastructure',
      required: false,
      default: 'pixflare',
      description: 'Project name used for resource naming',
      usedIn: ['terraform'],
      terraformVar: 'project_name',
      example: 'pixflare',
    },
    {
      name: 'ENVIRONMENT',
      type: 'string',
      category: 'infrastructure',
      required: false,
      default: 'production',
      description: 'Environment identifier (production, staging, dev)',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'environment',
      wranglerVar: 'ENVIRONMENT',
      example: 'production',
      validation: 'production | staging | development',
    },
    {
      name: 'SUBDOMAIN_APP',
      type: 'string',
      category: 'infrastructure',
      required: false,
      default: 'app',
      description: 'Subdomain for frontend application',
      usedIn: ['terraform'],
      terraformVar: 'subdomains.app',
      example: 'app',
    },
    {
      name: 'SUBDOMAIN_API',
      type: 'string',
      category: 'infrastructure',
      required: false,
      default: 'api',
      description: 'Subdomain for API',
      usedIn: ['terraform'],
      terraformVar: 'subdomains.api',
      example: 'api',
    },
    {
      name: 'SUBDOMAIN_CDN',
      type: 'string',
      category: 'infrastructure',
      required: false,
      default: 'cdn',
      description: 'Subdomain for CDN',
      usedIn: ['terraform'],
      terraformVar: 'subdomains.cdn',
      example: 'cdn',
    },
    {
      name: 'CDN_PUBLIC_HOST',
      type: 'string',
      category: 'runtime',
      required: true,
      description: 'Public hostname for CDN URLs (generated by Terraform)',
      usedIn: ['wrangler'],
      wranglerVar: 'CDN_PUBLIC_HOST',
      example: 'pixelflare.cc',
      notes: 'Generated from domain + subdomain or gateway config',
    },
    {
      name: 'API_HOST',
      type: 'string',
      category: 'runtime',
      required: true,
      description: 'API hostname (generated by Terraform)',
      usedIn: ['wrangler'],
      wranglerVar: 'API_HOST',
      example: 'pixelflare.cc/api',
      notes: 'Includes /api path when gateway is enabled',
    },
    {
      name: 'APP_HOST',
      type: 'string',
      category: 'runtime',
      required: true,
      description: 'Frontend application hostname (generated by Terraform)',
      usedIn: ['wrangler'],
      wranglerVar: 'APP_HOST',
      example: 'app.pixelflare.cc',
    },
    {
      name: 'CUSTOM_DOMAIN_FALLBACK_CNAME',
      type: 'string',
      category: 'runtime',
      required: false,
      description: 'CNAME target for custom domain verification (generated by Terraform)',
      usedIn: ['wrangler'],
      wranglerVar: 'CUSTOM_DOMAIN_FALLBACK_CNAME',
      example: 'cdn.pixelflare.cc',
      notes: 'Users point their custom domain CNAME to this value',
    },
  ],

  /** ==================== STORAGE & RESOURCES ==================== */
  storage: [
    {
      name: 'R2_BUCKET',
      type: 'string',
      category: 'storage',
      required: true,
      description: 'R2 bucket binding for image storage',
      usedIn: ['binding'],
      notes: 'Cloudflare R2 bucket binding (configured by Terraform)',
    },
    {
      name: 'R2_BUCKET_NAME',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'R2 bucket name for display in status endpoint',
      usedIn: ['wrangler'],
      wranglerVar: 'R2_BUCKET_NAME',
      notes: 'Generated by wrangler config script',
    },
    {
      name: 'R2_CUSTOM_DOMAIN',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Custom domain for R2 bucket (for image resizing)',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'r2_custom_domain',
      wranglerVar: 'R2_CUSTOM_DOMAIN',
      example: 'r2.pixelflare.cc',
    },
    {
      name: 'DB',
      type: 'string',
      category: 'storage',
      required: true,
      description: 'D1 database binding',
      usedIn: ['binding'],
      notes: 'Cloudflare D1 database binding (configured by Terraform)',
    },
    {
      name: 'D1_DB_NAME',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'D1 database name for display in status endpoint',
      usedIn: ['wrangler'],
      wranglerVar: 'D1_DB_NAME',
      notes: 'Generated by wrangler config script',
    },
    {
      name: 'KV_CACHE',
      type: 'string',
      category: 'storage',
      required: true,
      description: 'KV namespace binding for caching',
      usedIn: ['binding'],
      notes: 'Cloudflare KV namespace binding (configured by Terraform)',
    },
    {
      name: 'KV_CACHE_ID',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'KV namespace ID for display in status endpoint',
      usedIn: ['wrangler'],
      wranglerVar: 'KV_CACHE_ID',
      notes: 'Generated by wrangler config script',
    },
    {
      name: 'VARIANT_QUEUE',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Queue binding for image variant processing',
      usedIn: ['binding'],
      notes: 'Cloudflare Queue binding (configured by Terraform if ENABLE_QUEUES=true)',
    },
    {
      name: 'QUEUE_VARIANT_NAME',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Variant queue name for display in status endpoint',
      usedIn: ['wrangler'],
      wranglerVar: 'QUEUE_VARIANT_NAME',
      notes: 'Generated by wrangler config script',
    },
    {
      name: 'BACKUP_QUEUE',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Queue binding for backup sync',
      usedIn: ['binding'],
      notes: 'Cloudflare Queue binding (configured by Terraform if ENABLE_QUEUES=true)',
    },
    {
      name: 'CUSTOM_DOMAIN_QUEUE',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Queue binding for custom domain verification polling',
      usedIn: ['binding'],
      notes: 'Cloudflare Queue binding (configured by Terraform if ENABLE_CUSTOM_DOMAINS=true)',
    },
    {
      name: 'ANALYTICS',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Analytics Engine dataset binding',
      usedIn: ['binding'],
      notes:
        'Cloudflare Analytics Engine binding (configured by Terraform if ENABLE_ANALYTICS=true)',
    },
    {
      name: 'AI',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Workers AI binding',
      usedIn: ['binding'],
      notes: 'Cloudflare AI binding (configured by Terraform if ENABLE_AI_*=true)',
    },
    {
      name: 'VECTORIZE',
      type: 'string',
      category: 'storage',
      required: false,
      description: 'Vectorize index binding for semantic search',
      usedIn: ['binding'],
      notes: 'Cloudflare Vectorize binding (configured by Terraform if ENABLE_VECTORIZE=true)',
    },
  ],

  /** ==================== FEATURE FLAGS ==================== */
  'feature-flags': [
    {
      name: 'ENABLE_ACCESS',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      deprecated: {
        since: '2024',
        replacement: 'AUTH_MODE',
        reason: 'Use AUTH_MODE=cloudflare instead for better authentication flexibility',
      },
      description: 'Enable Cloudflare Access authentication',
      usedIn: ['terraform'],
      terraformVar: 'enable_access',
      notes: 'This is kept for backward compatibility.',
    },
    {
      name: 'ENABLE_QUEUES',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      description: 'Enable Cloudflare Queues for async processing',
      usedIn: ['terraform'],
      terraformVar: 'enable_queues',
    },
    {
      name: 'ENABLE_WORKER_ROUTES',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      description: 'Configure custom domain routes for Workers (api.domain.com, cdn.domain.com)',
      usedIn: ['terraform'],
      terraformVar: 'enable_worker_routes',
    },
    {
      name: 'ENABLE_ANALYTICS',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      description: 'Enable Analytics Engine',
      usedIn: ['terraform'],
      terraformVar: 'enable_analytics',
    },
    {
      name: 'ENABLE_VECTORIZE',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable Vectorize for semantic image search',
      usedIn: ['terraform'],
      terraformVar: 'enable_vectorize',
    },
    {
      name: 'ENABLE_AI_CLASSIFICATION',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable AI image classification',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'enable_ai_classification',
      wranglerVar: 'ENABLE_AI_CLASSIFICATION',
    },
    {
      name: 'ENABLE_AI_NSFW_DETECTION',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable AI NSFW detection',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'enable_ai_nsfw_detection',
      wranglerVar: 'ENABLE_AI_NSFW_DETECTION',
    },
    {
      name: 'AUDIT_LOG_ENABLED',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      description: 'Enable audit logging for all mutations',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'audit_log_enabled',
      wranglerVar: 'AUDIT_LOG_ENABLED',
    },
    {
      name: 'USAGE_LIMITS_ENABLED',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable usage limits and quotas',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'usage_limits_enabled',
      wranglerVar: 'USAGE_LIMITS_ENABLED',
    },
    {
      name: 'STRIPE_ENABLED',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable Stripe billing and subscriptions',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'stripe_enabled',
      wranglerVar: 'STRIPE_ENABLED',
      notes: 'When disabled, all users have unlimited usage. Enable for paid instances.',
    },
    {
      name: 'GITHUB_SPONSORS_CHECK_ENABLED',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable GitHub Sponsors integration for automatic pro plan upgrades',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'github_sponsors_check_enabled',
      wranglerVar: 'GITHUB_SPONSORS_CHECK_ENABLED',
      notes:
        'When enabled, users who sponsor the project on GitHub automatically get pro plan access.',
    },
    {
      name: 'STRIPE_SECRET_KEY',
      type: 'string',
      category: 'feature-flags',
      required: false,
      sensitive: true,
      description: 'Stripe secret API key for backend subscription management',
      usedIn: ['terraform'],
      terraformVar: 'stripe_secret_key',
      example: 'sk_test_... or sk_live_...',
      notes: 'Get from Stripe Dashboard > Developers > API keys. Use test keys for development.',
    },
    {
      name: 'STRIPE_PUBLISHABLE_KEY',
      type: 'string',
      category: 'feature-flags',
      required: false,
      description: 'Stripe publishable key for frontend',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'stripe_publishable_key',
      wranglerVar: 'STRIPE_PUBLISHABLE_KEY',
      example: 'pk_test_... or pk_live_...',
      notes: 'Safe to expose publicly. Get from Stripe Dashboard > Developers > API keys.',
    },
    {
      name: 'STRIPE_WEBHOOK_SECRET',
      type: 'string',
      category: 'feature-flags',
      required: false,
      sensitive: true,
      description: 'Stripe webhook signing secret for verifying webhook events',
      usedIn: ['terraform'],
      terraformVar: 'stripe_webhook_secret',
      example: 'whsec_...',
      notes:
        'Get from Stripe Dashboard > Developers > Webhooks after creating webhook endpoint. Endpoint URL: https://your-domain.com/v1/billing/webhook',
    },
    {
      name: 'ENABLE_CUSTOM_DOMAINS',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: false,
      description: 'Enable custom domain support (Cloudflare for SaaS)',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'enable_custom_domains',
      wranglerVar: 'ENABLE_CUSTOM_DOMAINS',
      notes: 'Allows users to serve images from their own subdomains',
    },
    {
      name: 'CUSTOM_DOMAIN_FALLBACK_CNAME',
      type: 'string',
      category: 'infrastructure',
      required: false,
      default: '',
      description: 'Fallback origin hostname for custom domains (e.g., domains.pixelflare.cc)',
      usedIn: ['wrangler'],
      wranglerVar: 'CUSTOM_DOMAIN_FALLBACK_CNAME',
      example: 'domains.pixelflare.cc',
      notes: 'Generated from custom_domain_fallback_subdomain in Terraform',
    },
    {
      name: 'ANALYTICS_REALTIME_ENABLED',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      description:
        'Write each image request straight to D1, when off the Analytics Engine import does it',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'analytics_realtime_enabled',
      wranglerVar: 'ANALYTICS_REALTIME_ENABLED',
    },
    {
      name: 'ANALYTICS_BATCH_ENABLED',
      type: 'boolean',
      category: 'feature-flags',
      required: false,
      default: true,
      description: 'Record traffic in Analytics Engine, for the import to read back into D1',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'analytics_batch_enabled',
      wranglerVar: 'ANALYTICS_BATCH_ENABLED',
    },
  ],

  /** ==================== UPLOAD CONFIGURATION ==================== */
  'upload-config': [
    {
      name: 'ALLOWED_VARIANTS',
      type: 'json',
      category: 'upload-config',
      required: false,
      default: '["w128","w256","w512","w1024","w1536","w2048","thumb","og-image"]',
      description: 'JSON array of allowed image variants',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'allowed_variants',
      wranglerVar: 'ALLOWED_VARIANTS',
      example: '["w128","w256","w512","w1024"]',
    },
    {
      name: 'DEFAULT_VARIANT',
      type: 'string',
      category: 'upload-config',
      required: false,
      default: 'w1024',
      description: 'Default image variant to serve',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'default_variant',
      wranglerVar: 'DEFAULT_VARIANT',
      example: 'w1024',
      validation: 'Must be in ALLOWED_VARIANTS',
    },
    {
      name: 'MAX_UPLOAD_BYTES',
      type: 'number',
      category: 'upload-config',
      required: false,
      default: 104857600,
      description: 'Maximum upload size in bytes',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'max_upload_bytes',
      wranglerVar: 'MAX_UPLOAD_BYTES',
      example: '104857600',
      notes: '100MB default',
    },
  ],

  /** ==================== OBSERVABILITY ==================== */
  observability: [
    {
      name: 'ENABLE_HEALTH_CHECKS',
      type: 'boolean',
      category: 'observability',
      required: false,
      default: true,
      description: 'Enable Cloudflare Health Checks for API endpoint monitoring',
      usedIn: ['terraform'],
      terraformVar: 'enable_health_checks',
      notes: 'Monitors /v1/status endpoint every 60s from 6 global regions. Free on all plans.',
    },
    {
      name: 'ENABLE_NOTIFICATIONS',
      type: 'boolean',
      category: 'observability',
      required: false,
      default: true,
      description:
        'Enable notification policies for alerts (requires notification destinations configured)',
      usedIn: ['terraform'],
      terraformVar: 'enable_notifications',
      notes:
        'Free on all plans. Requires email/webhook destinations set up in Cloudflare dashboard first.',
    },
    {
      name: 'ENABLE_WORKERS_USAGE_NOTIFICATIONS',
      type: 'boolean',
      category: 'observability',
      required: false,
      default: true,
      description:
        'Enable Workers usage notifications (must be configured manually in Cloudflare dashboard)',
      usedIn: ['documentation'],
      notes:
        'Terraform provider does not reliably support this. Configure at: https://dash.cloudflare.com/?to=/:account/notifications/configure',
    },
    {
      name: 'ENABLE_BILLING_ALERTS',
      type: 'boolean',
      category: 'observability',
      required: false,
      default: true,
      description:
        'Enable billing threshold alerts (must be configured manually in Cloudflare dashboard)',
      usedIn: ['documentation'],
      notes:
        'Terraform provider does not reliably support this. Configure at: https://dash.cloudflare.com/?to=/:account/notifications/configure',
    },
    {
      name: 'ENABLE_SSL_ALERTS',
      type: 'boolean',
      category: 'observability',
      required: false,
      default: true,
      description:
        'Enable SSL expiration alerts (must be configured manually in Cloudflare dashboard)',
      usedIn: ['documentation'],
      notes:
        'Terraform provider does not reliably support this. Configure at: https://dash.cloudflare.com/?to=/:account/notifications/configure',
    },
    {
      name: 'NOTIFICATION_EMAILS',
      type: 'list',
      category: 'observability',
      required: false,
      default: [],
      description: 'Comma-separated list of Cloudflare notification email integration IDs',
      usedIn: ['terraform'],
      terraformVar: 'notification_emails',
      example: '1a2b3c4d5e6f7g8h9i0j,2b3c4d5e6f7g8h9i0j1k',
      notes: 'Get IDs from: https://dash.cloudflare.com/?to=/:account/notifications/destinations',
    },
    {
      name: 'NOTIFICATION_WEBHOOK_IDS',
      type: 'list',
      category: 'observability',
      required: false,
      default: [],
      description:
        'Comma-separated list of Cloudflare webhook integration IDs (Slack, Discord, PagerDuty)',
      usedIn: ['terraform'],
      terraformVar: 'notification_webhook_ids',
      example: 'webhook_abc123,webhook_def456',
      notes: 'Create webhooks in Cloudflare dashboard for Slack/Discord/custom endpoints.',
    },
    {
      name: 'PAGERDUTY_INTEGRATION_IDS',
      type: 'list',
      category: 'observability',
      required: false,
      default: [],
      description: 'Comma-separated list of PagerDuty integration IDs for critical incidents',
      usedIn: ['terraform'],
      terraformVar: 'pagerduty_integration_ids',
      example: 'pagerduty_xyz789',
      notes: 'For 24/7 on-call rotations and incident management.',
    },
    {
      name: 'ENABLE_LOGPUSH',
      type: 'boolean',
      category: 'observability',
      required: false,
      default: false,
      description: 'Enable Cloudflare Logpush to R2 for long-term log retention',
      usedIn: ['deployment-script'],
      example: 'true',
      notes:
        'Requires Workers Paid plan ($5/month) and R2 API tokens. Setup script will guide you through creating R2 tokens if not provided.',
    },
    {
      name: 'R2_ACCESS_KEY_ID',
      type: 'string',
      category: 'observability',
      required: false,
      sensitive: true,
      description: 'R2 API token Access Key ID for Logpush',
      usedIn: ['deployment-script'],
      example: 'abc123...',
      notes:
        'Required when ENABLE_LOGPUSH=true. Create at Cloudflare Dashboard > R2 > Manage R2 API Tokens with Admin Read & Write permissions.',
    },
    {
      name: 'R2_SECRET_ACCESS_KEY',
      type: 'string',
      category: 'observability',
      required: false,
      sensitive: true,
      description: 'R2 API token Secret Access Key for Logpush',
      usedIn: ['deployment-script'],
      example: 'xyz789...',
      notes:
        'Required when ENABLE_LOGPUSH=true. Create at Cloudflare Dashboard > R2 > Manage R2 API Tokens with Admin Read & Write permissions.',
    },
    {
      name: 'LOGPUSH_R2_BUCKET',
      type: 'string',
      category: 'observability',
      required: false,
      description: 'R2 bucket name for storing logs (separate from app data bucket)',
      usedIn: ['deployment-script'],
      example: 'my-bucket-logs',
      notes:
        'Optional. Defaults to "{main-bucket-name}-logs" to keep logs separate from app data. Bucket will be created automatically if it doesn\'t exist.',
    },
    {
      name: 'LOGPUSH_PATH_PREFIX',
      type: 'string',
      category: 'observability',
      required: false,
      default: 'logs/workers',
      description: 'Path prefix for logs within R2 bucket',
      usedIn: ['deployment-script'],
      example: 'logs/workers',
      notes: 'Logs stored at: {bucket}/{prefix}/{YYYY}/{MM}/{DD}/file.log',
    },
  ],

  /** ==================== ANALYTICS & RETENTION ==================== */
  analytics: [
    {
      name: 'ANALYTICS_RETENTION_DAYS',
      type: 'number',
      category: 'analytics',
      required: false,
      default: 90,
      description: 'Number of days to retain analytics data',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'analytics_retention_days',
      wranglerVar: 'ANALYTICS_RETENTION_DAYS',
      validation: '1-365',
      issue: {
        severity: 'medium',
        description: 'Defined but NOT used in cleanup job - uses hard-coded value',
      },
    },
    {
      name: 'SOFT_DELETE_RETENTION_DAYS',
      type: 'number',
      category: 'analytics',
      required: false,
      default: 30,
      description: 'Number of days to retain soft-deleted images',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'soft_delete_retention_days',
      wranglerVar: 'SOFT_DELETE_RETENTION_DAYS',
      validation: '1-365',
      issue: {
        severity: 'medium',
        description: 'Defined but NOT used in cleanup job - uses hard-coded value',
      },
    },
    {
      name: 'CLEANUP_CRON',
      type: 'string',
      category: 'analytics',
      required: false,
      default: '0 1 * * *',
      description: 'Cron schedule for cleanup job (daily at 1 AM UTC)',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'cleanup_cron',
      example: '0 1 * * *',
      validation: 'Valid cron expression',
    },
    {
      name: 'ANALYTICS_AGGREGATION_CRON',
      type: 'string',
      category: 'analytics',
      required: false,
      default: '*/15 * * * *',
      description: 'Analytics import schedule, often enough to keep stats live with realtime off',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'analytics_aggregation_cron',
      example: '*/15 * * * *',
      validation: 'Valid cron expression',
    },
    {
      name: 'BACKUP_SYNC_CRON',
      type: 'string',
      category: 'analytics',
      required: false,
      default: '0 3 * * *',
      description: 'Cron schedule for backup sync (daily at 3 AM UTC)',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'backup_sync_cron',
      example: '0 3 * * *',
      validation: 'Valid cron expression',
    },
  ],

  /** ==================== TURNSTILE ==================== */
  turnstile: [
    {
      name: 'TURNSTILE_SITE_KEY',
      type: 'string',
      category: 'turnstile',
      required: false,
      default: '',
      description: 'Cloudflare Turnstile site key (public)',
      usedIn: ['terraform', 'wrangler'],
      terraformVar: 'turnstile_site_key',
      wranglerVar: 'TURNSTILE_SITE_KEY',
      example: '1x00000000000000000000AA',
      notes: 'Use test keys for development',
    },
    {
      name: 'TURNSTILE_SECRET_KEY',
      type: 'string',
      category: 'turnstile',
      required: false,
      default: '',
      sensitive: true,
      description: 'Cloudflare Turnstile secret key',
      usedIn: ['terraform', 'worker-secret'],
      terraformVar: 'turnstile_secret_key',
      example: '1x0000000000000000000000000000000AA',
      notes: 'Use test keys for development',
    },
  ],

  /** ==================== DEVELOPMENT ==================== */
  development: [
    {
      name: 'MOCK_AUTH_ENABLED',
      type: 'boolean',
      category: 'development',
      required: false,
      default: false,
      description: 'Enable mock authentication mode for testing',
      usedIn: ['wrangler'],
      wranglerVar: 'MOCK_AUTH_ENABLED',
      notes: 'Development only - allows X-Mock-Auth header',
    },
    {
      name: 'VITE_API_URL',
      type: 'string',
      category: 'development',
      required: false,
      description: 'Frontend API URL override (auto-set from DOMAIN for SSR)',
      usedIn: ['frontend'],
      example: 'https://pixelflare.cc/api',
      notes:
        'Defaults: http://localhost:8787 (dev), /api (browser prod), https://{DOMAIN}/api (SSR prod). Auto-set in deploy script.',
    },
    {
      name: 'VITE_DOMAIN',
      type: 'string',
      category: 'development',
      required: false,
      description: 'Frontend URL override (optional - will use window host if not set)',
      usedIn: ['frontend'],
      example: 'pixelflare.cc',
      notes: '',
    },
    {
      name: 'VITE_MOCK_AUTH',
      type: 'boolean',
      category: 'development',
      required: false,
      default: false,
      description: 'Enable mock authentication in frontend',
      usedIn: ['frontend'],
      notes: 'Development only',
    },
    {
      name: 'VITE_AUTH_MODE',
      type: 'string',
      category: 'development',
      required: false,
      description: 'Frontend auth mode detection (auto-passed from AUTH_MODE)',
      usedIn: ['frontend'],
      notes:
        'Automatically set from AUTH_MODE during build. Used by SSR config to determine if SSR should be enabled.',
      validation: 'none | cloudflare | authjs',
    },
    {
      name: 'VITE_DISABLE_SSR',
      type: 'boolean',
      category: 'development',
      required: false,
      description: 'Disable server-side rendering for auth compatibility',
      usedIn: ['frontend'],
      notes:
        'Auto-set based on AUTH_MODE if not specified. Set to true for Cloudflare Access (cookies dont cross subdomains). Set to false for Auth.js (cookies configured with domain attribute).',
      validation: 'true | false',
    },
    {
      name: 'VERSION',
      type: 'string',
      category: 'development',
      required: false,
      description: 'Application version, taken from the root package.json',
      usedIn: ['wrangler'],
      wranglerVar: 'VERSION',
      example: '0.1.0',
      notes:
        'Build metadata, not configuration. Injected by scripts/tasks/09-deploy-workers.sh via `wrangler deploy --var`, so it is not written into the generated wrangler config. Reported by GET /v1/status.',
    },
    {
      name: 'GIT_COMMIT',
      type: 'string',
      category: 'development',
      required: false,
      description: 'Git commit SHA the deployed Worker was built from',
      usedIn: ['wrangler'],
      wranglerVar: 'GIT_COMMIT',
      example: '8ba1357f0c2e4d1a9b3f5e7c8d0a2b4c6e8f0a1b',
      notes:
        'Injected at deploy time like VERSION. Suffixed with `-dirty` when built from an uncommitted working tree. Reported by GET /v1/status.',
    },
    {
      name: 'BUNDLE_SHA256',
      type: 'string',
      category: 'development',
      required: false,
      description: 'SHA-256 of the built Worker bundle',
      usedIn: ['wrangler'],
      wranglerVar: 'BUNDLE_SHA256',
      example: '517306de157ef8b0a9de0c8a680b6244f9ed5ccab2c33da0dc8c2ffb89f3a451',
      notes:
        'Injected at deploy time like VERSION. Vars are runtime metadata rather than bundled code, so this does not alter the hash it describes. Matches the entry in the GitHub release checksums.txt.',
    },
  ],
};

/** Flattened list of all environment variables */
const ALL_ENV_VARS = Object.values(ENV_SCHEMA).flat();

/** Get variables by usage type */
function getVarsByUsage(usage) {
  return ALL_ENV_VARS.filter((v) => v.usedIn.includes(usage));
}

/** Get variables by category */
function getVarsByCategory(category) {
  return ALL_ENV_VARS.filter((v) => v.category === category);
}

/** Get required variables */
function getRequiredVars() {
  return ALL_ENV_VARS.filter((v) => v.required);
}

/** Get variables with issues */
function getVarsWithIssues(severity) {
  return ALL_ENV_VARS.filter((v) => v.issue && (!severity || v.issue.severity === severity));
}

/** Get variable by name */
function getVarByName(name) {
  return ALL_ENV_VARS.find((v) => v.name === name);
}

/** Validate an environment variable value */
function validateVarValue(varDef, value) {
  if (varDef.required && (value === undefined || value === null || value === '')) {
    return false;
  }

  switch (varDef.type) {
    case 'boolean':
      return typeof value === 'boolean' || value === 'true' || value === 'false';
    case 'number':
      return !isNaN(Number(value));
    case 'json':
      try {
        JSON.parse(value);
        return true;
      } catch {
        return false;
      }
    case 'list':
      return Array.isArray(value) || typeof value === 'string';
    case 'string':
    default:
      return typeof value === 'string' || value === undefined;
  }
}

module.exports = {
  ENV_SCHEMA,
  ALL_ENV_VARS,
  getVarsByUsage,
  getVarsByCategory,
  getRequiredVars,
  getVarsWithIssues,
  getVarByName,
  validateVarValue,
};

/**
Written in plain ol' javascript, because it's easier to run in CI/CD (without compilation)
But, if it were typescript, this would be what the interface and types would be like:

export type EnvCategory = 'auth' | 'infrastructure' | 'runtime' | 'storage'
  | 'feature-flags' | 'upload-config' | 'analytics' | 'turnstile' | 'development';

export type EnvUsedIn = 'terraform' | 'worker-secret' | 'wrangler' | 'binding' | 'frontend';

type EnvVarCommon = {
  name: string;
  category: EnvCategory;
  required: boolean;
  description: string;
  usedIn: EnvUsedIn[];
  sensitive?: boolean;
  autoGenerate?: boolean;
  deprecated?: {
    since?: string;
    replacement?: string;
    reason: string;
  };
  example?: string;
  validation?: string;
  notes?: string;
  terraformVar?: string;
  wranglerVar?: string;
  issue?: {
    severity: 'critical' | 'medium';
    description: string;
  };
};

export type EnvVarDefinition =
  | (EnvVarCommon & { type: 'string'; default?: string; })
  | (EnvVarCommon & { type: 'list'; default?: string[]; })
  | (EnvVarCommon & { type: 'boolean'; default?: boolean; })
  | (EnvVarCommon & { type: 'number'; default?: number; })
  | (EnvVarCommon & { type: 'json'; default?: string; });

export interface EnvSchema {
  auth: EnvVarDefinition[];
  infrastructure: EnvVarDefinition[];
  storage: EnvVarDefinition[];
  'feature-flags': EnvVarDefinition[];
  'upload-config': EnvVarDefinition[];
  analytics: EnvVarDefinition[];
  turnstile: EnvVarDefinition[];
  development: EnvVarDefinition[];
}

*/
