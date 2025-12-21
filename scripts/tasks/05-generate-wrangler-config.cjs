#!/usr/bin/env node
/**
 * Generate wrangler.toml from Terraform outputs
 *
 * Usage:
 *   ./scripts/tasks/05-generate-wrangler-config.cjs [prod|dev]
 */

const path = require('path');
const { execSync } = require('child_process');
const { writeFile, generateHeader, readTerraformOutput, logger } = require('../lib/env-generator.cjs');

const ROOT_DIR = path.join(__dirname, '../..');
const TERRAFORM_DIR = path.join(ROOT_DIR, 'terraform');

const QUEUE_CONFIG = {
  variant: { batch: 5, timeout: 30, retries: 3 },
  backup: { batch: 10, timeout: 60, retries: 3 },
  custom_domain: { batch: 5, timeout: 30, retries: 3 }
};

function generateWranglerConfig(config, environment) {
  const lines = [];

  lines.push(generateHeader(
    'scripts/tasks/05-generate-wrangler-config.cjs',
    'terraform/outputs.tf',
    ['DO NOT COMMIT - contains resource IDs']
  ));

  // Basic config
  lines.push(`name = "${config.name}"`);
  lines.push('main = "src/index.ts"');
  lines.push(`compatibility_date = "${process.env.WRANGLER_COMPATIBILITY_DATE || '2024-11-01'}"`);
  // lines.push('compatibility_flags = ["nodejs_compat"]'); // Adding this will break everything. Don't uncomment.
  lines.push('');

  // D1 Database
  lines.push('[[d1_databases]]', 'binding = "DB"');
  lines.push(`database_name = "${config.d1_database_name}"`);
  lines.push(`database_id = "${config.d1_database_id}"`);
  lines.push('migrations_dir = "../../packages/database/migrations"', '');

  // R2 Bucket
  lines.push('[[r2_buckets]]', 'binding = "R2_BUCKET"');
  lines.push(`bucket_name = "${config.r2_bucket_name}"`, '');

  // KV Namespace
  lines.push('[[kv_namespaces]]', 'binding = "KV_CACHE"');
  lines.push(`id = "${config.kv_namespace_id}"`, '');

  // Queues
  const addQueue = (name, cfg) => {
    if (!name) return;
    lines.push('[[queues.producers]]', `binding = "${cfg.binding}"`, `queue = "${name}"`, '');
    lines.push('[[queues.consumers]]', `queue = "${name}"`);
    lines.push(`max_batch_size = ${cfg.batch}`, `max_batch_timeout = ${cfg.timeout}`, `max_retries = ${cfg.retries}`, '');
  };

  if (config.variant_queue_name) {
    addQueue(config.variant_queue_name, { ...QUEUE_CONFIG.variant, binding: 'VARIANT_QUEUE' });
  }

  if (config.backup_queue_name) {
    addQueue(config.backup_queue_name, { ...QUEUE_CONFIG.backup, binding: 'BACKUP_QUEUE' });
  }

  if (config.custom_domain_queue_name) {
    addQueue(config.custom_domain_queue_name, { ...QUEUE_CONFIG.custom_domain, binding: 'CUSTOM_DOMAIN_QUEUE' });
  }

  // Analytics Engine
  if (config.enable_analytics === true && config.analytics_dataset_name) {
    lines.push('[[analytics_engine_datasets]]', 'binding = "ANALYTICS"');
    lines.push(`dataset = "${config.analytics_dataset_name}"`, '');
  }

  // AI Binding
  if (config.enable_ai_classification === true || config.enable_ai_nsfw_detection === true) {
    lines.push('[ai]', 'binding = "AI"', '');
  }

  // Vectorize
  if (config.vectorize_index_name) {
    lines.push('[[vectorize]]', 'binding = "VECTORIZE"');
    lines.push(`index_name = "${config.vectorize_index_name}"`, '');
  }

  // Environment Variables
  lines.push('[vars]');
  const addVar = (key, value) => value && lines.push(`${key} = "${value}"`);

  addVar('CDN_PUBLIC_HOST', config.cdn_public_host);
  addVar('API_HOST', config.api_host);
  addVar('APP_HOST', config.app_host);
  addVar('ENVIRONMENT', environment);
  addVar('R2_BUCKET_NAME', config.r2_bucket_name);
  addVar('D1_DB_NAME', config.d1_database_name);
  addVar('KV_CACHE_ID', config.kv_namespace_id);
  addVar('QUEUE_VARIANT_NAME', config.variant_queue_name);
  addVar('CF_ACCESS_AUD', config.cf_access_aud);
  addVar('CF_ACCESS_CERTS_URL', config.cf_access_certs_url);
  addVar('AUTH_MODE', config.auth_mode || 'cloudflare');
  addVar('GITHUB_OAUTH_CLIENT_ID', config.github_oauth_client_id);
  addVar('GOOGLE_OAUTH_CLIENT_ID', config.google_oauth_client_id);
  addVar('R2_CUSTOM_DOMAIN', config.r2_custom_domain);
  addVar('FRONTEND_HOST', config.frontend_host);
  addVar('ANALYTICS_REALTIME_ENABLED', config.analytics_realtime_enabled || 'true');
  addVar('ANALYTICS_BATCH_ENABLED', config.analytics_batch_enabled || 'true');
  addVar('ANALYTICS_RETENTION_DAYS', config.analytics_retention_days || '90');
  addVar('SOFT_DELETE_RETENTION_DAYS', config.soft_delete_retention_days || '30');
  addVar('ENABLE_AI_CLASSIFICATION', config.enable_ai_classification || 'false');
  addVar('ENABLE_AI_NSFW_DETECTION', config.enable_ai_nsfw_detection || 'false');
  addVar('AUDIT_LOG_ENABLED', config.audit_log_enabled || 'true');
  addVar('USAGE_LIMITS_ENABLED', config.usage_limits_enabled || 'false');
  addVar('STRIPE_ENABLED', config.stripe_enabled || 'false');
  addVar('STRIPE_PUBLISHABLE_KEY', config.stripe_publishable_key);
  addVar('ENABLE_CUSTOM_DOMAINS', config.enable_custom_domains || 'false');
  addVar('CUSTOM_DOMAIN_FALLBACK_CNAME', config.custom_domain_fallback_cname);
  addVar('CLOUDFLARE_ZONE_ID', config.cloudflare_zone_id);
  addVar('ALLOWED_VARIANTS', (config.allowed_variants || '["w128","w256","w512","w1024","w1536","w2048","thumb","og-image"]').replace(/"/g, '\\"'));
  addVar('DEFAULT_VARIANT', config.default_variant || 'w1024');
  addVar('MAX_UPLOAD_BYTES', config.max_upload_bytes || '104857600');
  addVar('TURNSTILE_SITE_KEY', config.turnstile_site_key);

  lines.push('');

  // Cron Triggers
  const crons = [
    config.cleanup_cron || '0 1 * * *',
    config.analytics_aggregation_cron || '0 2 * * *',
    config.backup_sync_cron || '0 3 * * *'
  ];
  lines.push('[triggers]');
  lines.push(`crons = [${crons.map(c => `"${c}"`).join(', ')}]`, '');

  // Observability
  lines.push('[observability]', 'enabled = true', '');
  lines.push('[observability.logs]');
  lines.push('enabled = true', 'invocation_logs = true', 'head_sampling_rate = 0.1');

  return lines.join('\n');
}

function extractEnvironment(name) {
  const match = name.match(/^[^-]+-([^-]+)-[^-]+$/);
  return match ? match[1] : 'production';
}

function main() {
  const envArg = process.argv[2] || 'prod';
  const environment = envArg === 'dev' || envArg === 'development' ? 'dev' : 'prod';
  const outputFile = path.join(
    ROOT_DIR,
    `packages/api/wrangler.${environment === 'dev' ? 'dev' : 'production'}.toml`
  );

  logger.info(`Generating wrangler config for ${environment}...`);

  try {
    // Check Terraform availability
    try {
      execSync('terraform --version', { cwd: TERRAFORM_DIR, stdio: 'ignore', timeout: 5000 });
    } catch {
      logger.error('Terraform not found. Install from https://www.terraform.io/');
      process.exit(1);
    }

    logger.info('Reading Terraform outputs...');
    const config = readTerraformOutput(TERRAFORM_DIR);

    if (!config || Object.keys(config).length === 0) {
      logger.error('Terraform output empty. Run: cd terraform && terraform apply');
      process.exit(1);
    }

    const required = ['name', 'd1_database_id', 'd1_database_name', 'r2_bucket_name', 'kv_namespace_id'];
    const missing = required.filter(field => !config[field]);

    if (missing.length > 0) {
      logger.error(`Missing Terraform outputs: ${missing.join(', ')}`);
      process.exit(1);
    }

    const detectedEnv = extractEnvironment(config.name);
    const content = generateWranglerConfig(config, detectedEnv);
    writeFile(outputFile, content);

    logger.success(`✓ Generated ${outputFile}`);
    console.log(`\nWorker: ${config.name}`);
    console.log(`Environment: ${detectedEnv}`);
    console.log(`AI: ${config.enable_ai_classification === true || config.enable_ai_nsfw_detection === true ? 'Enabled' : 'Disabled'}`);
    console.log(`\nNext: cd packages/api && npx wrangler deploy`);
  } catch (error) {
    logger.error(`Failed: ${error.message}`);
    process.exit(1);
  }
}

main();
