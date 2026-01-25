#!/usr/bin/env node
/**
 * Generate terraform.tfvars from .env file
 *
 * Usage:
 *   ./scripts/tasks/02-env-to-tfvars.cjs [env-file] [output-file]
 */

const path = require('path');
const {
  validatePath,
  readEnvFile,
  writeFile,
  generateHeader,
  validateEnv,
  getMissingVars,
  getVarsByUsage,
  getTerraformVarName,
  formatForTerraform,
  getVarValue,
  logger,
} = require('../lib/env-generator.cjs');

const ROOT_DIR = path.join(__dirname, '../..');
const DEFAULT_ENV_FILE = path.join(ROOT_DIR, '.env');
const DEFAULT_OUTPUT_FILE = path.join(ROOT_DIR, 'terraform/terraform.tfvars');

function generateTerraformVars(env) {
  const lines = [];
  const terraformVars = getVarsByUsage('terraform');

  lines.push(generateHeader(
    'scripts/tasks/02-env-to-tfvars.cjs',
    '.env',
    ['DO NOT COMMIT - contains secrets']
  ));

  // Helper to add variable
  const addVar = (varName) => {
    const varDef = terraformVars.find(v => v.name === varName);
    if (!varDef) return;
    const value = getVarValue(varDef, env);
    if (value !== undefined) {
      lines.push(`${getTerraformVarName(varDef)} = ${formatForTerraform(varDef, value)}`);
    }
  };

  // Core config
  ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'DOMAIN'].forEach(addVar);
  lines.push('');

  addVar('PROJECT_NAME');
  addVar('ENVIRONMENT');
  lines.push('');

  // Subdomains
  lines.push('subdomains = {');
  ['SUBDOMAIN_APP', 'SUBDOMAIN_API', 'SUBDOMAIN_CDN'].forEach(varName => {
    const varDef = terraformVars.find(v => v.name === varName);
    if (varDef) {
      const key = varName.replace('SUBDOMAIN_', '').toLowerCase();
      lines.push(`  ${key} = ${formatForTerraform(varDef, getVarValue(varDef, env))}`);
    }
  });
  lines.push('}', '');

  // Feature flags
  lines.push('# Feature Flags');
  terraformVars.filter(v => v.name.startsWith('ENABLE_')).forEach(varDef => {
    const value = getVarValue(varDef, env);
    if (value !== undefined) {
      lines.push(`${getTerraformVarName(varDef)} = ${formatForTerraform(varDef, value)}`);
    }
  });
  lines.push('');

  // Other flags
  ['AUDIT_LOG_ENABLED', 'USAGE_LIMITS_ENABLED', 'ANALYTICS_REALTIME_ENABLED', 'ANALYTICS_BATCH_ENABLED'].forEach(addVar);
  lines.push('');

  // Stripe Billing
  if (env.STRIPE_ENABLED === 'true') {
    lines.push('# Stripe Billing');
    addVar('STRIPE_ENABLED');
    if (env.STRIPE_PUBLISHABLE_KEY) addVar('STRIPE_PUBLISHABLE_KEY');
    if (env.STRIPE_SECRET_KEY) addVar('STRIPE_SECRET_KEY');
    if (env.STRIPE_WEBHOOK_SECRET) addVar('STRIPE_WEBHOOK_SECRET');
    lines.push('');
  }

  // Upload & retention
  lines.push('# Upload & Retention');
  ['ALLOWED_VARIANTS', 'DEFAULT_VARIANT', 'MAX_UPLOAD_BYTES',
   'CLEANUP_CRON', 'ANALYTICS_AGGREGATION_CRON', 'BACKUP_SYNC_CRON',
   'ANALYTICS_RETENTION_DAYS', 'SOFT_DELETE_RETENTION_DAYS'].forEach(addVar);
  lines.push('');

  // Optional configs
  if (env.ACCESS_TEAM_DOMAIN) {
    lines.push('# Cloudflare Access');
    addVar('ACCESS_TEAM_DOMAIN');
    lines.push('');
  }

  // Auth.js configuration
  if (env.AUTH_MODE) {
    lines.push('# Auth.js');
    addVar('AUTH_MODE');
    if (env.AUTH_SECRET) addVar('AUTH_SECRET');
    if (env.GITHUB_OAUTH_CLIENT_ID) {
      addVar('GITHUB_OAUTH_CLIENT_ID');
      if (env.GITHUB_OAUTH_CLIENT_SECRET) addVar('GITHUB_OAUTH_CLIENT_SECRET');
    }
    if (env.GOOGLE_OAUTH_CLIENT_ID) {
      addVar('GOOGLE_OAUTH_CLIENT_ID');
      if (env.GOOGLE_OAUTH_CLIENT_SECRET) addVar('GOOGLE_OAUTH_CLIENT_SECRET');
    }
    if (env.MICROSOFT_OAUTH_CLIENT_ID) {
      addVar('MICROSOFT_OAUTH_CLIENT_ID');
      if (env.MICROSOFT_OAUTH_CLIENT_SECRET) addVar('MICROSOFT_OAUTH_CLIENT_SECRET');
    }
    lines.push('');
  }

  if (env.API_HASH_SECRET) {
    lines.push(`api_hash_secret = "${env.API_HASH_SECRET}"`, '');
  }

  if (env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY) {
    lines.push('# Turnstile');
    lines.push(`turnstile_site_key   = "${env.TURNSTILE_SITE_KEY}"`);
    lines.push(`turnstile_secret_key = "${env.TURNSTILE_SECRET_KEY}"`, '');
  }

  if (env.ALLOWED_EMAILS) addVar('ALLOWED_EMAILS');
  if (env.ALLOWED_EMAIL_DOMAINS) addVar('ALLOWED_EMAIL_DOMAINS');

  // Monitoring & Notifications
  if (env.NOTIFICATION_EMAILS || env.NOTIFICATION_WEBHOOK_IDS || env.PAGERDUTY_INTEGRATION_IDS) {
    lines.push('# Monitoring & Notifications');
    if (env.NOTIFICATION_EMAILS) addVar('NOTIFICATION_EMAILS');
    if (env.NOTIFICATION_WEBHOOK_IDS) addVar('NOTIFICATION_WEBHOOK_IDS');
    if (env.PAGERDUTY_INTEGRATION_IDS) addVar('PAGERDUTY_INTEGRATION_IDS');
    lines.push('');
  }

  // Custom domains credentials (set same token for both)
  if (env.ENABLE_CUSTOM_DOMAINS === 'true') {
    lines.push('# Custom Domains Configuration');
    if (env.CLOUDFLARE_ZONE_ID) {
      lines.push(`cloudflare_zone_id_for_custom_domains = "${env.CLOUDFLARE_ZONE_ID}"`);
    }
    if (env.CLOUDFLARE_API_TOKEN) {
      lines.push(`cloudflare_api_token_for_custom_domains = "${env.CLOUDFLARE_API_TOKEN}"`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function main() {
  const envFile = validatePath(process.argv[2], DEFAULT_ENV_FILE, 'env file');
  const outputFile = validatePath(process.argv[3], DEFAULT_OUTPUT_FILE, 'output file');

  logger.info(`Generating terraform.tfvars from ${path.basename(envFile)}...`);

  try {
    const env = readEnvFile(envFile);

    const validation = validateEnv(env, 'terraform');
    if (!validation.valid) {
      logger.error('Validation failed:');
      validation.errors.forEach(err => logger.error(`  - ${err}`));
      process.exit(1);
    }

    validation.warnings.forEach(warn => logger.warn(warn));

    const missingVars = getMissingVars(env, 'terraform');
    if (missingVars.length > 0) {
      logger.error('Missing required variables:');
      missingVars.forEach(v => logger.error(`  - ${v.name}: ${v.description}`));
      process.exit(1);
    }

    const content = generateTerraformVars(env);
    writeFile(outputFile, content);

    logger.success(`✓ Generated ${outputFile}`);
    console.log('\nNext: cd terraform && terraform plan && terraform apply');
  } catch (error) {
    logger.error(`Failed: ${error.message}`);
    process.exit(1);
  }
}

main();
