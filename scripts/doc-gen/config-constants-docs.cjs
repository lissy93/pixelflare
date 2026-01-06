#!/usr/bin/env node
/**
 * Configuration Constants Docs Generator
 * > Generates documentation for all config constants with types and descriptions.
 * Inputs: packages/config/src (all TypeScript files)
 * Outputs: packages/docs/develop/reference/configuration-constants.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/config/src'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/configuration-constants.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('Configuration Constants Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const parseConfigFile = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const fileName = path.basename(filePath, '.ts');
  const constants = [];

  // Extract exported constants
  const exportRegex = /export const (\w+)(?:\s*:\s*[^=]+)?\s*=\s*([^;]+)/g;
  let match;

  while ((match = exportRegex.exec(content)) !== null) {
    const [, name, value] = match;

    // Skip function definitions
    if (value.trim().startsWith('(') || value.includes('=>')) continue;

    // Clean up the value
    let cleanValue = value.trim();
    if (cleanValue.length > 100) {
      cleanValue = cleanValue.substring(0, 100) + '...';
    }

    constants.push({ name, value: cleanValue, file: fileName });
  }

  return constants;
};

const parseAllConfigs = (configDir) => {
  const files = fs.readdirSync(configDir)
    .filter(f => f.endsWith('.ts') && f !== 'index.ts')
    .map(f => path.join(configDir, f));

  const allConstants = [];
  const byCategory = {};

  files.forEach(file => {
    const constants = parseConfigFile(file);
    const category = path.basename(file, '.ts');

    constants.forEach(c => allConstants.push(c));

    if (constants.length > 0) {
      byCategory[category] = constants;
    }
  });

  return { allConstants, byCategory };
};

const generateMarkdown = (data) => {
  const { allConstants, byCategory } = data;
  const categoryCount = Object.keys(byCategory).length;

  let md = `---
title: Configuration Constants
description: Application configuration constants and defaults
priority: 30
---

# Configuration Constants

Centralized configuration constants from the [\`@pixflare/config\`](https://github.com/Lissy93/pixelflare/tree/main/packages/config) package.

:::info Constants Overview
**${allConstants.length} constants** across **${categoryCount} categories**
:::

:::tip Auto-generated
Generated from [\`config/src/\`](https://github.com/Lissy93/pixelflare/tree/main/packages/config/src). Run \`pnpm docs:gen\` to update.
:::

`;

  // Sort categories alphabetically
  const categories = Object.keys(byCategory).sort();

  categories.forEach(category => {
    const constants = byCategory[category];
    const title = category
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    md += `## ${title}\n\n`;
    md += `**Source:** [\`config/src/${category}.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/${category}.ts)\n\n`;

    constants.forEach(c => {
      md += `### \`${c.name}\`\n\n`;
      md += `\`\`\`typescript\n${c.value}\n\`\`\`\n\n`;
    });

    md += `---\n\n`;
  });

  md += `**Total Categories:** ${categoryCount}\n`;
  md += `**Total Constants:** ${allConstants.length}`;

  return md;
};

const main = () => {
  const config = parseArgs();
  log('Generating configuration constants documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Config directory not found: ${config.input}`);
    }

    const data = parseAllConfigs(config.input);

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const markdown = generateMarkdown(data);
    fs.writeFileSync(config.output, markdown, 'utf-8');

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Categories: ${Object.keys(data.byCategory).length}`, 1);
    log(`Constants: ${data.allConstants.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
