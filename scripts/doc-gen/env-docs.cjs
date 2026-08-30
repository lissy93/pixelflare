#!/usr/bin/env node
/**
 * Environment Variables Docs Generator
 * > Generates documentation for all environment variables from env-schema.
 * Inputs: scripts/lib/env-schema.cjs
 * Outputs: packages/docs/deploy/reference/environment-variables.md
 */

const fs = require('fs');
const path = require('path');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(SCRIPT_DIR, '../lib/env-schema.cjs'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/deploy/reference/environment-variables.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log(`
Environment Variable Documentation Generator

Usage: node env-docs.cjs [options]

Options:
  -i, --input <path>   Path to env-schema.cjs (default: ../lib/env-schema.cjs)
  -o, --output <path>  Path to output markdown file (default: packages/docs/deploy/reference/environment-variables.md)
  -h, --help           Show this help message

Examples:
  node env-docs.cjs
  node env-docs.cjs --input ./my-schema.cjs --output ./output.md
  node env-docs.cjs -i schema.cjs -o docs.md
`);
      process.exit(0);
    }
    if ((arg === '--input' || arg === '-i') && args[i + 1]) {
      config.input = path.resolve(process.cwd(), args[++i]);
    }
    if ((arg === '--output' || arg === '-o') && args[i + 1]) {
      config.output = path.resolve(process.cwd(), args[++i]);
    }
  }

  return config;
};

const config = parseArgs();
const { ENV_SCHEMA, getRequiredVars } = require(config.input);

const CATEGORY_INFO = {
  auth: { title: 'Authentication & Security', priority: 1 },
  infrastructure: { title: 'Infrastructure', priority: 2 },
  storage: { title: 'Storage & Resources', priority: 3 },
  'feature-flags': { title: 'Feature Flags', priority: 4 },
  'upload-config': { title: 'Upload Configuration', priority: 5 },
  analytics: { title: 'Analytics & Retention', priority: 6 },
  observability: { title: 'Observability & Logging', priority: 7 },
  turnstile: { title: 'Turnstile', priority: 8 },
  development: { title: 'Development', priority: 9 },
};

const USAGE_LABELS = {
  terraform: 'Terraform',
  'worker-secret': 'Worker Secret',
  wrangler: 'Wrangler Config',
  binding: 'Worker Binding',
  frontend: 'Frontend',
};

const STYLES = {
  'required-badge': 'display: inline-block; padding: 2px 8px; margin-left: 8px; font-size: 0.75em; font-weight: 600; color: #fff; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;',
  'sensitive-badge': 'display: inline-block; padding: 2px 8px; margin-left: 8px; font-size: 0.75em; font-weight: 600; color: #fff; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;',
  'optional-badge': 'display: inline-block; padding: 2px 8px; margin-left: 8px; font-size: 0.75em; font-weight: 600; color: #475569; background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%); border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;',
  'deprecated-badge': 'display: inline-block; padding: 2px 8px; margin-left: 8px; font-size: 0.75em; font-weight: 600; color: #fff; background: linear-gradient(135deg, #94a3b8 0%, #64748b 100%); border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px; text-decoration: line-through;',
  'default-value': 'opacity: 0.7; font-size: 0.9em;',
  'usage-badge': 'display: inline-block; padding: 2px 6px; margin: 2px 4px 2px 0; font-size: 0.8em; font-weight: 500; color: #1e293b; background: #e2e8f0; border-radius: 3px; border: 1px solid #cbd5e1;',
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const join = (...parts) => parts.filter(Boolean).join('\n') + '\n';

const formatDefault = (def) => {
  if (def.default === undefined) return '';
  const val = def.default;
  if (def.type === 'string') return `"${val}"`;
  if (def.type === 'list') return val.length === 0 ? '[]' : `[${val.map(v => `"${v}"`).join(', ')}]`;
  if (def.type === 'json') return `\`${val}\``;
  return val.toString();
};

const badge = (type, text) => `<span class="${type}-badge">${text}</span>`;

const alert = (type, title, msg) => `> [!${type}]${title ? ' ' + title : ''}\n> ${msg}\n`;

const formatType = (def) => {
  const type = def.type === 'list' ? 'string[]' : def.type;
  const defaultSpan = def.default !== undefined ? ` <span class="default-value">(default: ${formatDefault(def)})</span>` : '';
  return `\`${type}\`${defaultSpan}`;
};

const getSortedCategories = () => Object.entries(ENV_SCHEMA)
  .sort(([a], [b]) => CATEGORY_INFO[a].priority - CATEGORY_INFO[b].priority);

const generateAlerts = (def) => {
  const alerts = [];
  if (def.deprecated) {
    const msg = `This variable is deprecated${def.deprecated.since ? ` since ${def.deprecated.since}` : ''}. ${def.deprecated.replacement ? `Use \`${def.deprecated.replacement}\` instead. ` : ''}${def.deprecated.reason}`;
    alerts.push(alert('CAUTION', 'Deprecated', msg));
  }
  if (def.required) alerts.push(alert('IMPORTANT', '', 'This variable is **required**. The application will not function without it.'));
  if (def.sensitive) alerts.push(alert('WARNING', 'Sensitive Value', 'Never commit this to version control. Store securely and pass via environment variables or secrets manager.'));
  if (def.autoGenerate) alerts.push(alert('NOTE', 'Auto-generated', 'Terraform generates this automatically if not provided. You typically do not need to set this manually.'));
  return alerts.join('');
};

const generateDetails = (def) => {
  const details = [`- **Type:** ${formatType(def)}`];
  const badges = [
    def.required ? badge('required', 'required') : badge('optional', 'optional'),
    def.sensitive ? badge('sensitive', 'sensitive') : '',
    def.deprecated ? badge('deprecated', 'deprecated') : '',
  ].filter(Boolean).join(' ');
  details.push(`- **Required:** ${badges}`);
  if (def.default !== undefined && !def.autoGenerate) details.push(`- **Default:** \`${formatDefault(def)}\``);
  details.push(`- **Used in:** ${def.usedIn.map(u => badge('usage', USAGE_LABELS[u] || u)).join(' ')}`);
  if (def.example) details.push(`- **Example:** \`${def.example}\``);
  if (def.validation) details.push(`- **Validation:** \`${def.validation}\``);
  if (def.terraformVar) {
    const vars = [def.terraformVar, def.terraformVarAlt].filter(Boolean);
    details.push(`- **Terraform:** \`${vars.join('`, `')}\``);
  }
  if (def.wranglerVar) details.push(`- **Wrangler:** \`${def.wranglerVar}\``);
  return details.join('\n') + '\n';
};

const generateVariable = (def) => join(
  `### \`${def.name}\`\n`,
  generateAlerts(def),
  `${def.description}\n`,
  generateDetails(def),
  def.notes ? alert('TIP', '', def.notes) : '',
  def.issue ? alert(def.issue.severity === 'critical' ? 'CAUTION' : 'WARNING',
    def.issue.severity === 'critical' ? 'Critical Issue' : 'Known Issue', def.issue.description) : ''
);

const generateCategory = (category, vars) => {
  const info = CATEGORY_INFO[category];
  const required = vars.filter(v => v.required).length;
  const total = vars.length;
  const hasRequired = required > 0;

  return join(
    `## ${info.title}\n`,
    hasRequired ? `<details open>\n<summary>${required} required, ${total - required} optional (${total} total)</summary>\n` : '',
    vars.map(generateVariable).join(''),
    hasRequired ? '</details>\n' : ''
  );
};

const generateStats = () => {
  const all = Object.values(ENV_SCHEMA).flat();
  const stats = [
    `${all.length} total variables`,
    `${all.filter(v => v.required).length} required`,
    `${all.filter(v => !v.required).length} optional`,
    `${all.filter(v => v.sensitive).length} sensitive`,
  ];
  const deprecated = all.filter(v => v.deprecated).length;
  if (deprecated > 0) stats.push(`${deprecated} deprecated`);
  return `:::info Summary\n**${stats.join(' · ')}**\n:::\n`;
};

const generateQuickRef = () => {
  const vars = getRequiredVars().map(def =>
    `# ${def.description.split('.')[0]}\n${def.name}="${def.example || 'your-value-here'}"\n`
  ).join('\n');
  return `## Quick Reference\n\nMinimum required environment variables:\n\n\`\`\`bash\n${vars}\`\`\`\n`;
};

const generateTOC = () => {
  const sections = getSortedCategories().map(([cat, vars]) => {
    const items = vars.map(def => {
      const anchor = def.name.toLowerCase().replace(/_/g, '-');
      const badges = [
        def.required ? badge('required', 'required') : '',
        def.sensitive ? badge('sensitive', 'sensitive') : '',
      ].filter(Boolean).join(' ');
      return `- [\`${def.name}\`](#${anchor})${badges ? ' ' + badges : ''}`;
    }).join('\n');
    return `### ${CATEGORY_INFO[cat].title}\n\n${items}\n`;
  }).join('\n');
  return `## Table of Contents\n\nJump to any environment variable:\n\n${sections}`;
};

const generateUsage = () => `## Usage Guide

### Where Variables Are Used

- **Terraform**: Variables passed to Terraform during infrastructure deployment
- **Worker Secret**: Sensitive values stored as Cloudflare Worker secrets
- **Wrangler Config**: Variables in wrangler configuration (auto-generated)
- **Worker Binding**: Cloudflare resource bindings (R2, D1, KV, Queues, etc.)
- **Frontend**: Variables used in SvelteKit frontend build

### Setting Variables

Create a \`.env\` file in the project root:

\`\`\`bash
# Copy example file
cp .env.example .env

# Edit with your values
nano .env
\`\`\`

For Terraform deployment, you can also use:

\`\`\`bash
# Copy Terraform example
cp terraform/terraform.tfvars.example terraform/terraform.tfvars

# Edit with your values
nano terraform/terraform.tfvars
\`\`\`
`;

const generateEnvTemplate = () => {
  const sections = getSortedCategories().map(([cat, vars]) => {
    const title = CATEGORY_INFO[cat].title;
    const items = vars.map(def => {
      const desc = def.description.split('\n')[0];
      const prefix = def.required ? '' : '# ';
      const deprecatedNote = def.deprecated ? ' (DEPRECATED)' : '';
      const value = def.example || (def.default !== undefined ? formatDefault(def).replace(/`/g, '') : '');
      return `# ${desc}\n${prefix}${def.name}=${value}${deprecatedNote}\n`;
    }).join('\n');
    return `# ${title}\n# ${'-'.repeat(title.length + 2)}\n\n${items}`;
  }).join('\n');

  return `## Complete .env Template

Copy this template to create your \`.env\` file:

\`\`\`bash
# ====================================================================
# Pixelflare Environment Variables
# Auto-generated template - uncomment and fill in values as needed
# ====================================================================

${sections}
\`\`\`
`;
};

const generateStyles = () => {
  const rules = Object.entries(STYLES).map(([cls, style]) => {
    const props = style.split('; ').map(p => `  ${p};`).join('\n');
    return `.${cls} {\n${props}\n}`;
  }).join('\n\n');

  const darkModes = [
    'html.dark .usage-badge {\n  color: #e2e8f0;\n  background: #334155;\n  border-color: #475569;\n}',
    'html.dark .optional-badge {\n  color: #cbd5e1;\n  background: linear-gradient(135deg, #334155 0%, #1e293b 100%);\n}',
  ].join('\n\n');

  return `<style>\n${rules}\n\n${darkModes}\n</style>`;
};

const generateMarkdown = () => {
  const header = `---
title: Environment Variables
description: Complete reference for all environment variables used in Pixelflare
priority: 61
---

# Environment Variables Reference

This page provides a complete reference for all environment variables used in Pixelflare.

${generateStats()}
:::tip Auto-generated Documentation
This documentation is automatically generated from the environment schema. See \`scripts/lib/env-schema.cjs\` for the source.
:::
`;

  const notes = `---

## Notes

- Auto-generated variables are created by Terraform if not provided
- Sensitive variables should never be committed to version control
- Worker bindings are configured automatically by Terraform
- Deprecated variables are kept for backward compatibility but should be replaced
- For deployment guides, see [Terraform Setup](/deploy/reference/terraform)
- For more details on specific features, see the [Configuration](/deploy/config/) guides
`;

  return join(
    header,
    generateQuickRef(),
    generateTOC(),
    generateUsage(),
    getSortedCategories().map(([cat, vars]) => generateCategory(cat, vars)).join(''),
    '---\n',
    generateEnvTemplate(),
    notes,
    generateStyles()
  );
};

log('Generating environment variable documentation...');
log(`Input: ${config.input}`, 1);

const main = async () => {
  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Input file not found: ${config.input}`);
    }

    const markdown = generateMarkdown();
    const changed = await writeDoc(config.output, markdown);

    const all = Object.values(ENV_SCHEMA).flat();
    log(changed ? '✓ Documentation updated' : '○ Documentation already up to date');
    log(`Output: ${config.output}`, 1);
    log(`Variables: ${all.length} (${getRequiredVars().length} required)`, 1);
    log(`Categories: ${Object.keys(ENV_SCHEMA).length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
