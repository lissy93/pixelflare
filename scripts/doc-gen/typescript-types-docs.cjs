#!/usr/bin/env node
/**
 * TypeScript Types Docs Generator
 * > Generates documentation for shared TypeScript types, interfaces, and enums.
 * Inputs: packages/shared/src/types/
 * Outputs: packages/docs/develop/reference/typescript-types.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/shared/src/types'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/typescript-types.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('TypeScript Types Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const parseTypes = (dirPath) => {
  const content = fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => fs.readFileSync(path.join(dirPath, f), 'utf-8'))
    .join('\n');
  const types = [];

  // Find exported interfaces (excluding QueueMessage ones)
  const interfaceRegex = /export interface (\w+(?:Resource|Config|Options|Info|Status|Env))\s*{([^}]+)}/g;
  let match;

  while ((match = interfaceRegex.exec(content)) !== null) {
    const [, name, body] = match;
    const fields = [];

    // Parse fields
    const lines = body.split('\n');
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('//')) return;

      const fieldMatch = trimmed.match(/^(\w+)(\??):\s*([^;]+);?/);
      if (fieldMatch) {
        const [, fieldName, optional, fieldType] = fieldMatch;
        fields.push({
          name: fieldName,
          type: fieldType.trim(),
          optional: !!optional,
        });
      }
    });

    types.push({ name, fields });
  }

  return types;
};

const generateMarkdown = (types) => {
  let md = `---
title: TypeScript Types Reference
description: Shared TypeScript type definitions
priority: 32
---

# TypeScript Types Reference

Shared TypeScript interfaces from [\`@pixflare/shared\`](https://github.com/Lissy93/pixelflare/tree/main/packages/shared).

:::info Types Overview
**${types.length} exported interfaces**
:::

:::tip Auto-generated
Generated from [\`shared/src/types\`](https://github.com/Lissy93/pixelflare/blob/main/packages/shared/src/types). Run \`pnpm docs:gen\` to update.
:::

`;

  types.forEach(type => {
    md += `## ${type.name}\n\n`;
    md += `\`\`\`typescript\ninterface ${type.name} {\n`;

    type.fields.forEach(field => {
      const optionalMark = field.optional ? '?' : '';
      md += `  ${field.name}${optionalMark}: ${field.type};\n`;
    });

    md += `}\n\`\`\`\n\n`;

    if (type.fields.length > 0) {
      md += `| Field | Type | Required |\n`;
      md += `|-------|------|----------|\n`;
      type.fields.forEach(field => {
        const required = field.optional ? 'No' : 'Yes';
        md += `| \`${field.name}\` | \`${field.type}\` | ${required} |\n`;
      });
      md += `\n`;
    }

    md += `---\n\n`;
  });

  md += `**Import from:** \`@pixflare/shared/types\`\n\n`;
  md += `**Source:** [\`shared/src/types\`](https://github.com/Lissy93/pixelflare/blob/main/packages/shared/src/types)`;

  return md;
};

const main = () => {
  const config = parseArgs();
  log('Generating TypeScript types documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Types directory not found: ${config.input}`);
    }

    const types = parseTypes(config.input);

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const markdown = generateMarkdown(types);
    fs.writeFileSync(config.output, markdown, 'utf-8');

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Types: ${types.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
