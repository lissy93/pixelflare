/**
 * Environment Variable Generator Utilities
 * Shared utilities for reading env-schema and generating configuration files.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const {
  ENV_SCHEMA,
  ALL_ENV_VARS,
  getVarsByUsage,
  getVarByName,
} = require('./env-schema.cjs');

const PROJECT_ROOT = path.resolve(__dirname, '../..');

/** ==================== SECURITY ==================== */

function validatePath(userPath, defaultPath, description) {
  const targetPath = userPath || defaultPath;
  const resolved = path.resolve(targetPath);

  if (!resolved.startsWith(PROJECT_ROOT)) {
    throw new Error(`Security: ${description} must be within project. Got: ${targetPath}`);
  }

  return resolved;
}

function sanitizeError(error) {
  const message = error.message || String(error);
  return message
    .replace(/([a-zA-Z0-9_-]{32,})/g, '[REDACTED]')
    .replace(/(['"])[^'"]*(?:token|secret|password|key)[^'"]*\1/gi, '[REDACTED]');
}

/** ==================== FILE I/O ==================== */

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Environment file not found: ${filePath}\n` +
      `Absolute: ${path.resolve(filePath)}\n` +
      `Tip: Copy .env.example to .env and fill in values`
    );
  }

  const content = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, ''); // Remove BOM
  const env = {};

  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const match = trimmed.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (match) {
      const [, key, value] = match;

      if (!/^[A-Z][A-Z0-9_]*$/.test(key)) {
        console.warn(`Skipping invalid variable name: ${key}`);
        continue;
      }

      const cleanValue = stripQuotes(value.trim());
      if (cleanValue.includes('$(') || cleanValue.includes('`')) {
        console.warn(`Potentially dangerous value for ${key}, use with caution`);
      }

      env[key] = cleanValue;
    }
  }

  return env;
}

function writeFile(filePath, content) {
  const dir = path.dirname(filePath);
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }

  try {
    fs.accessSync(dir, fs.constants.W_OK);
  } catch {
    throw new Error(`Directory not writable: ${dir}`);
  }

  fs.writeFileSync(filePath, content, 'utf-8');
}

/** ==================== STRING UTILITIES ==================== */

function stripQuotes(value) {
  if ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

function toSnakeCase(str) {
  return str.toLowerCase();
}

/** ==================== TYPE CONVERSION ==================== */

function parseBool(value, defaultValue = false) {
  if (!value || value === '') return defaultValue;

  const normalized = String(value).toLowerCase().trim();

  if (['true', '1', 'yes'].includes(normalized)) return true;
  if (['false', '0', 'no'].includes(normalized)) return false;

  throw new Error(`Invalid boolean: "${value}". Expected: true/false, 1/0, yes/no`);
}

function parseNumber(value, defaultValue = 0) {
  if (!value || value === '') return defaultValue;
  const num = Number(value);
  if (isNaN(num)) throw new Error(`Invalid number: "${value}"`);
  return num;
}

function parseJson(value, defaultValue) {
  if (!value || value === '') return defaultValue;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`Invalid JSON: "${value}"`);
  }
}

function parseList(value, defaultValue = []) {
  if (!value || value === '') return defaultValue;
  return value.split(',').map(item => item.trim()).filter(Boolean);
}

/** ==================== FORMAT CONVERSION ==================== */

function escapeForConfig(str) {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

function formatForTerraform(varDef, value) {
  if (value === undefined || value === null || value === '') {
    return varDef.default !== undefined ? formatForTerraform(varDef, varDef.default) : '""';
  }

  switch (varDef.type) {
    case 'boolean':
      return parseBool(String(value)).toString();
    case 'number':
      return parseNumber(String(value)).toString();
    case 'json':
      const jsonStr = typeof value === 'string' ? value : JSON.stringify(value);
      return `"${escapeForConfig(jsonStr)}"`;
    case 'list':
      const list = Array.isArray(value) ? value : parseList(String(value));
      return `[${list.map(item => `"${item}"`).join(', ')}]`;
    default:
      return `"${String(value)}"`;
  }
}

function formatForWrangler(varDef, value) {
  if (value === undefined || value === null || value === '') {
    return varDef.default !== undefined ? formatForWrangler(varDef, varDef.default) : '""';
  }

  // Wrangler stores everything as strings
  switch (varDef.type) {
    case 'json':
    case 'list':
      const str = typeof value === 'string' ? value : JSON.stringify(value);
      return `"${escapeForConfig(str)}"`;
    default:
      return `"${String(value)}"`;
  }
}

/** ==================== VALIDATION ==================== */

function validateEnv(env, usage = null) {
  const errors = [];
  const warnings = [];

  const varsToCheck = usage ? getVarsByUsage(usage) : ALL_ENV_VARS;

  for (const varDef of varsToCheck) {
    if (varDef.required && !env[varDef.name] && varDef.default === undefined) {
      errors.push(`Required variable ${varDef.name} is not set`);
    }
  }

  const knownVars = new Set(ALL_ENV_VARS.map(v => v.name));
  for (const key of Object.keys(env)) {
    if (!knownVars.has(key)) {
      warnings.push(`Unknown variable ${key}`);
    }
  }

  for (const varDef of ALL_ENV_VARS) {
    const value = env[varDef.name];
    if (!value) continue;

    try {
      if (varDef.type === 'number') parseNumber(value);
      if (varDef.type === 'json') JSON.parse(value);
      if (varDef.type === 'boolean') parseBool(value);
    } catch (err) {
      errors.push(`${varDef.name}: ${err.message}`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

function getMissingVars(env, usage) {
  return getVarsByUsage(usage).filter(
    v => v.required && !env[v.name] && v.default === undefined
  );
}

/** ==================== GENERATION HELPERS ==================== */

function generateHeader(tool, sourceFile, warnings = []) {
  const lines = [
    `# Auto-generated by ${tool}`,
    `# Generated: ${new Date().toISOString()}`,
    sourceFile && `# Source: ${sourceFile}`,
    ...warnings.map(w => `# WARNING: ${w}`),
    '# DO NOT EDIT MANUALLY',
    ''
  ].filter(Boolean);

  return lines.join('\n');
}

function getVarValue(varDef, env) {
  const value = env[varDef.name];
  return (value !== undefined && value !== '') ? value : varDef.default;
}

function getTerraformVarName(varDef) {
  return varDef.terraformVar || toSnakeCase(varDef.name);
}

/** ==================== TERRAFORM INTEGRATION ==================== */

function readTerraformOutput(terraformDir) {
  const resolvedPath = path.resolve(terraformDir);
  const expectedPath = path.resolve(PROJECT_ROOT, 'terraform');

  if (!resolvedPath.startsWith(path.dirname(expectedPath))) {
    throw new Error('Invalid terraform directory path');
  }

  try {
    const output = execSync('terraform output -json wrangler_config', {
      cwd: resolvedPath,
      encoding: 'utf-8',
      timeout: 30000,
    });

    return JSON.parse(output);
  } catch (error) {
    throw new Error(
      `Failed to read Terraform output. Run 'terraform apply' first.\n` +
      `Error: ${sanitizeError(error)}`
    );
  }
}

/** ==================== LOGGING ==================== */

const colors = {
  INFO: '\x1b[36m', WARN: '\x1b[33m', ERROR: '\x1b[31m', SUCCESS: '\x1b[32m', RESET: '\x1b[0m'
};

const logger = {
  info: (msg) => console.log(`${colors.INFO}INFO${colors.RESET} ${msg}`),
  warn: (msg) => console.log(`${colors.WARN}WARN${colors.RESET} ${msg}`),
  error: (msg) => console.log(`${colors.ERROR}ERROR${colors.RESET} ${msg}`),
  success: (msg) => console.log(`${colors.SUCCESS}SUCCESS${colors.RESET} ${msg}`),
};

module.exports = {
  validatePath,
  readEnvFile,
  writeFile,
  stripQuotes,
  toSnakeCase,
  parseBool,
  parseNumber,
  parseJson,
  parseList,
  formatForTerraform,
  formatForWrangler,
  validateEnv,
  getMissingVars,
  generateHeader,
  getVarValue,
  getTerraformVarName,
  readTerraformOutput,
  logger,
  ENV_SCHEMA,
  ALL_ENV_VARS,
  getVarsByUsage,
  getVarByName,
};
