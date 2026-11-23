#!/usr/bin/env node
/**
 * Generate wrangler.toml from Terraform outputs
 *
 * Usage:
 *   ./scripts/tasks/05-generate-wrangler-config.cjs [prod|dev]
 */

const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const { writeFile, generateHeader, readTerraformOutput, logger } = require('../lib/env-generator.cjs');
const { getVarsByUsage } = require('../lib/env-schema.cjs');

const ROOT_DIR = path.join(__dirname, '../..');
const TERRAFORM_DIR = path.join(ROOT_DIR, 'terraform');

// Load .env file if it exists
const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=:#]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, ''); // Remove quotes
      if (!process.env[key]) { // Don't override existing env vars
        process.env[key] = value;
      }
  }
  });
}

// Build metadata, stamped in by 09-deploy-workers.sh with `wrangler deploy --var`
const DEPLOY_INJECTED_VARS = new Set(['VERSION', 'GIT_COMMIT', 'BUNDLE_SHA256']);

const QUEUE_CONFIG = {
  variant: { batch: 5, timeout: 30, retries: 3 },
  backup: { batch: 10, timeout: 60, retries: 3 },
  custom_domain: { batch: 5, timeout: 30, retries: 3 },
  webhook: { batch: 10, timeout: 30, retries: 3 }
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

  // Enable Logpush if configured via ENABLE_LOGPUSH env var
  const enableLogpush = process.env.ENABLE_LOGPUSH === 'true';
  if (enableLogpush) {
    lines.push('logpush = true');
  }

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

  if (config.webhook_queue_name) {
    addQueue(config.webhook_queue_name, { ...QUEUE_CONFIG.webhook, binding: 'WEBHOOK_QUEUE' });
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

  // Worker version metadata, populated by Cloudflare at deploy
  lines.push('[version_metadata]', 'binding = "CF_VERSION_METADATA"', '');

  // Environment Variables - dynamically generated from schema
  lines.push('[vars]');

  // Get all wrangler variables from schema
  const wranglerVars = getVarsByUsage('wrangler');

  const addedVars = new Set();
  const addVar = (key, value) => {
    if (value !== undefined && value !== null && value !== '' && !addedVars.has(key)) {
      lines.push(`${key} = "${String(value).replace(/"/g, '\\"')}"`);
      addedVars.add(key);
    }
  };

  // Add all schema-defined wrangler vars
  for (const varDef of wranglerVars) {
    const wranglerKey = varDef.wranglerVar || varDef.name;
    const terraformKey = varDef.terraformVar;

    if (DEPLOY_INJECTED_VARS.has(wranglerKey)) {
      continue;
    }

    // Special case: ENVIRONMENT - check .env first, then use detected environment
    let value;
    if (wranglerKey === 'ENVIRONMENT') {
      // Prefer explicit ENVIRONMENT from .env, fallback to auto-detected
      value = process.env.ENVIRONMENT || environment;
    } else {
      // Get value from terraform output (uses snake_case keys)
      value = terraformKey ? config[terraformKey] : config[varDef.name.toLowerCase()];
    }

    // Apply default if no value provided
    if ((value === undefined || value === null || value === '') && varDef.default !== undefined) {
      value = varDef.default;
    }

    // Skip if still no value
    if (value === undefined || value === null || value === '') {
      continue;
    }

    // Convert booleans and numbers to strings
    if (typeof value === 'boolean') {
      value = value ? 'true' : 'false';
    } else if (typeof value === 'number') {
      value = String(value);
    }

    addVar(wranglerKey, value);
  }

  lines.push('');

  // Cron Triggers
  const crons = [
    config.cleanup_cron || '0 1 * * *',
    config.analytics_aggregation_cron || '*/15 * * * *',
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
