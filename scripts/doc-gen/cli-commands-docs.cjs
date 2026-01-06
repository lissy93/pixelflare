#!/usr/bin/env node
/**
 * CLI Commands Docs Generator
 * > Generates documentation for all CLI commands from Makefile and package.json.
 * Inputs: Makefile, package.json
 * Outputs: packages/docs/develop/reference/cli-reference.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    makefile: path.resolve(PROJECT_ROOT, 'Makefile'),
    packageJson: path.resolve(PROJECT_ROOT, 'package.json'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/cli-reference.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('CLI Commands Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const parseMakefile = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const targets = [];

  // Match targets with ## comments
  const targetRegex = /^([a-zA-Z0-9_-]+):.*?##\s*(.+)$/gm;
  let match;

  while ((match = targetRegex.exec(content)) !== null) {
    const [, name, description] = match;
    targets.push({ name, description });
  }

  return targets;
};

const parsePackageJson = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const pkg = JSON.parse(content);
  const scripts = [];

  if (pkg.scripts) {
    Object.entries(pkg.scripts).forEach(([name, command]) => {
      scripts.push({ name, command });
    });
  }

  return scripts;
};

const generateMarkdown = (makeTargets, npmScripts) => {
  let md = `---
title: CLI Commands Reference
description: Available Make targets and npm scripts
priority: 25
---

# CLI Commands Reference

All available commands for development, building, testing, and deployment.

:::info Commands Overview
**${makeTargets.length} Make targets** · **${npmScripts.length} npm scripts**
:::

:::tip Auto-generated
Generated from [\`Makefile\`](https://github.com/Lissy93/pixelflare/blob/main/Makefile) and [\`package.json\`](https://github.com/Lissy93/pixelflare/blob/main/package.json). Run \`pnpm docs:gen\` to update.
:::

## Make Commands

Run with: \`make <target>\`

| Command | Description |
|---------|-------------|
${makeTargets.map(t => `| \`${t.name}\` | ${t.description} |`).join('\n')}

## npm/pnpm Scripts

Run with: \`pnpm <script>\` or \`npm run <script>\`

| Script | Command |
|--------|---------|
${npmScripts.map(s => `| \`${s.name}\` | \`${s.command}\` |`).join('\n')}

---

**Quick Start:**
\`\`\`bash
make setup      # First-time setup
make dev        # Start development
pnpm docs:gen   # Generate documentation
\`\`\`
`;

  return md;
};

const main = () => {
  const config = parseArgs();
  log('Generating CLI commands documentation...');

  try {
    const makeTargets = parseMakefile(config.makefile);
    const npmScripts = parsePackageJson(config.packageJson);

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const markdown = generateMarkdown(makeTargets, npmScripts);
    fs.writeFileSync(config.output, markdown, 'utf-8');

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Make targets: ${makeTargets.length}`, 1);
    log(`npm scripts: ${npmScripts.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
