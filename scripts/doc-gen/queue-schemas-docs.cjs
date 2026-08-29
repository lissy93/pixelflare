#!/usr/bin/env node
/**
 * Queue Schemas Docs Generator
 * > Generates documentation for Cloudflare Queue message schemas.
 * Inputs: packages/shared/src/types/
 * Outputs: packages/docs/develop/reference/queue-schemas.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/shared/src/types'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/queue-schemas.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('Queue Schemas Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const parseQueueSchemas = (dirPath) => {
  const content = fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => fs.readFileSync(path.join(dirPath, f), 'utf-8'))
    .join('\n');
  const schemas = [];

  // Find queue message interfaces
  const queueRegex = /export interface (\w+QueueMessage)\s*{([^}]+)}/g;
  let match;

  while ((match = queueRegex.exec(content)) !== null) {
    const [, name, body] = match;
    const fields = [];

    // Parse fields
    const fieldRegex = /(\w+):\s*([^;]+);/g;
    let fieldMatch;

    while ((fieldMatch = fieldRegex.exec(body)) !== null) {
      const [, fieldName, fieldType] = fieldMatch;

      // Extract comment if present
      const lines = content.substring(0, fieldMatch.index).split('\n');
      const lastLine = lines[lines.length - 1];
      const commentMatch = lastLine.match(/\/\/\s*(.+)$/);
      const comment = commentMatch ? commentMatch[1].trim() : '';

      fields.push({
        name: fieldName,
        type: fieldType.trim(),
        comment,
      });
    }

    schemas.push({ name, fields });
  }

  return schemas;
};

const generateMarkdown = (schemas) => {
  let md = `---
title: Queue Message Schemas
description: Cloudflare Queue message type definitions
priority: 35
---

# Queue Message Schemas

TypeScript interfaces for Cloudflare Queue messages.

:::info Schemas Overview
**${schemas.length} queue types** defined
:::

:::tip Auto-generated
Generated from [\`shared/src/types\`](https://github.com/Lissy93/pixelflare/blob/main/packages/shared/src/types). Run \`pnpm docs:gen\` to update.
:::

`;

  schemas.forEach(schema => {
    md += `## ${schema.name}\n\n`;
    md += `\`\`\`typescript\ninterface ${schema.name} {\n`;

    schema.fields.forEach(field => {
      if (field.comment) {
        md += `  // ${field.comment}\n`;
      }
      md += `  ${field.name}: ${field.type};\n`;
    });

    md += `}\n\`\`\`\n\n`;

    if (schema.fields.length > 0) {
      md += `| Field | Type | Description |\n`;
      md += `|-------|------|-------------|\n`;
      schema.fields.forEach(field => {
        md += `| \`${field.name}\` | \`${field.type}\` | ${field.comment || '-'} |\n`;
      });
      md += `\n`;
    }

    md += `---\n\n`;
  });

  md += `**Source:** [\`shared/src/types\`](https://github.com/Lissy93/pixelflare/blob/main/packages/shared/src/types)`;

  return md;
};

const main = () => {
  const config = parseArgs();
  log('Generating queue schemas documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Types directory not found: ${config.input}`);
    }

    const schemas = parseQueueSchemas(config.input);

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const markdown = generateMarkdown(schemas);
    fs.writeFileSync(config.output, markdown, 'utf-8');

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Schemas: ${schemas.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
