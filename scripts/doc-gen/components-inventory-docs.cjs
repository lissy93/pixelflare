#!/usr/bin/env node
/**
 * Components Inventory Generator
 * > Generates catalog of all Svelte components organized by category.
 * Inputs: packages/frontend/src (all Svelte files)
 * Outputs: packages/docs/develop/reference/components.md
 */

const fs = require('fs');
const path = require('path');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    componentsDir: path.resolve(PROJECT_ROOT, 'packages/frontend/src'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/components.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('Components Inventory Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const findSvelteFiles = (dir, files = []) => {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name > b.name ? 1 : -1));

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      findSvelteFiles(fullPath, files);
    } else if (entry.isFile() && entry.name.endsWith('.svelte')) {
      files.push(fullPath);
    }
  }

  return files;
};

const extractComponentDescription = (filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');

    // Look for JSDoc style comments at the beginning
    const jsdocMatch = content.match(/<!--\s*@component\s*([\s\S]*?)-->/);
    if (jsdocMatch) {
      return jsdocMatch[1].trim();
    }

    // Look for first HTML comment
    const commentMatch = content.match(/<!--\s*(.*?)\s*-->/);
    if (commentMatch) {
      const comment = commentMatch[1].trim();
      if (!comment.startsWith('@') && comment.length < 100) {
        return comment;
      }
    }

    return null;
  } catch (error) {
    return null;
  }
};

const categorizeComponents = (files, baseDir) => {
  const categories = new Map();

  files.forEach(file => {
    const relativePath = path.relative(baseDir, file);
    const parts = relativePath.split(path.sep);

    // Determine category
    let category = 'Other';
    if (parts.includes('lib')) {
      const libIndex = parts.indexOf('lib');
      if (parts[libIndex + 1] === 'components' && parts.length > libIndex + 2) {
        category = parts[libIndex + 2];
      }
    } else if (parts.includes('routes')) {
      category = 'Routes';
    }

    const fileName = path.basename(file);
    const componentName = fileName.replace('.svelte', '');
    const description = extractComponentDescription(file);

    if (!categories.has(category)) {
      categories.set(category, []);
    }

    categories.get(category).push({
      name: componentName,
      path: relativePath,
      description
    });
  });

  // Sort categories and components
  const sorted = new Map(
    Array.from(categories.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([cat, components]) => [
        cat,
        components.sort((a, b) => a.name.localeCompare(b.name))
      ])
  );

  return sorted;
};

const generateMarkdown = (categories, totalComponents) => {
  const categoryNames = Array.from(categories.keys());

  let md = `---
title: Components Inventory
description: Svelte components reference and catalog
priority: 55
---

# Components Inventory

Complete catalog of Svelte components in the frontend application.

:::info Components Overview
**${totalComponents} components** across **${categoryNames.length} categories**
:::

:::tip Auto-generated
Generated from [\`frontend/src\`](https://github.com/Lissy93/pixelflare/tree/main/packages/frontend/src). Run \`pnpm docs:gen\` to update.
:::

## Categories

`;

  categories.forEach((components, category) => {
    md += `### ${category}\n\n`;
    md += `${components.length} component${components.length !== 1 ? 's' : ''}\n\n`;

    components.forEach(comp => {
      md += `#### ${comp.name}\n\n`;
      const githubPath = comp.path.replace(/\\/g, '/');
      md += `**Path:** [\`${comp.path}\`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/${githubPath})\n\n`;
      if (comp.description) {
        md += `${comp.description}\n\n`;
      }
    });

    md += `---\n\n`;
  });

  md += `## Quick Reference\n\n`;
  md += `| Component | Category | Path |\n`;
  md += `|-----------|----------|------|\n`;

  categories.forEach((components, category) => {
    components.forEach(comp => {
      md += `| \`${comp.name}\` | ${category} | \`${path.dirname(comp.path)}\` |\n`;
    });
  });

  md += `\n---\n\n**Source:** \`packages/frontend/src\`\n`;

  return md;
};

const main = async () => {
  const config = parseArgs();
  log('Generating components inventory documentation...');
  log(`Input: ${config.componentsDir}`, 1);

  try {
    const files = findSvelteFiles(config.componentsDir);

    const categories = categorizeComponents(files, config.componentsDir);
    const totalComponents = files.length;

    const markdown = generateMarkdown(categories, totalComponents);
    const changed = await writeDoc(config.output, markdown);

    log(changed ? '✓ Documentation updated' : '○ Documentation already up to date');
    log(`Output: ${config.output}`, 1);
    log(`Components: ${totalComponents}`, 1);
    log(`Categories: ${categories.size}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
