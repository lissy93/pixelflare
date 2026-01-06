#!/usr/bin/env node
/**
 * Dependencies Docs Generator
 * > Generates documentation for all workspace packages and their dependencies.
 * Inputs: packages (all package.json files)
 * Outputs: packages/docs/develop/reference/dependencies.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/dependencies.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('Dependencies Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const findPackageJsonFiles = (dir, files = []) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    // Skip node_modules, .svelte-kit, and dist directories
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.svelte-kit' || entry.name === 'dist') {
        continue;
      }
      findPackageJsonFiles(fullPath, files);
    } else if (entry.isFile() && entry.name === 'package.json') {
      files.push(fullPath);
    }
  }

  return files;
};

const parsePackageJson = (filePath) => {
  const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const relativePath = path.relative(PROJECT_ROOT, filePath);

  return {
    name: content.name,
    version: content.version,
    path: relativePath,
    dependencies: content.dependencies || {},
    devDependencies: content.devDependencies || {},
    peerDependencies: content.peerDependencies || {},
    engines: content.engines || {}
  };
};

const collectAllDependencies = (packages) => {
  const allDeps = new Map();

  packages.forEach(pkg => {
    Object.entries(pkg.dependencies).forEach(([name, version]) => {
      if (!allDeps.has(name)) {
        allDeps.set(name, { version, type: 'dependency', usedBy: [] });
      }
      allDeps.get(name).usedBy.push(pkg.name);
    });

    Object.entries(pkg.devDependencies).forEach(([name, version]) => {
      if (!allDeps.has(name)) {
        allDeps.set(name, { version, type: 'devDependency', usedBy: [] });
      } else if (allDeps.get(name).type === 'devDependency') {
        allDeps.get(name).usedBy.push(pkg.name);
      }
    });
  });

  return Array.from(allDeps.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

const generateMarkdown = (packages) => {
  const workspacePackages = packages.filter(p => p.name && p.name.startsWith('@pixflare/'));
  const rootPackage = packages.find(p => p.name === 'pixflare');
  const allDeps = collectAllDependencies(packages);

  const externalDeps = allDeps.filter(d => !d.name.startsWith('@pixflare/') && !d.name.startsWith('workspace:'));
  const totalDeps = externalDeps.filter(d => d.type === 'dependency').length;
  const totalDevDeps = externalDeps.filter(d => d.type === 'devDependency').length;

  let md = `---
title: Dependencies Reference
description: Package dependencies and version management
priority: 45
---

# Dependencies Reference

Complete inventory of package dependencies across the project.

:::info Dependencies Overview
**${workspacePackages.length} workspace packages** · **${totalDeps} dependencies** · **${totalDevDeps} dev dependencies**
:::

:::tip Auto-generated
Generated from all \`package.json\` files. Run \`pnpm docs:gen\` to update.
:::

## Workspace Packages

Internal packages in the monorepo.

`;

  workspacePackages.forEach(pkg => {
    md += `### ${pkg.name}\n\n`;
    md += `**Version:** ${pkg.version}\n\n`;
    const pkgPath = path.dirname(pkg.path);
    md += `**Path:** [\`${pkgPath}\`](https://github.com/Lissy93/pixelflare/tree/main/${pkgPath})\n\n`;

    const deps = Object.keys(pkg.dependencies);
    const devDeps = Object.keys(pkg.devDependencies);

    if (deps.length > 0) {
      md += `**Dependencies (${deps.length}):**\n`;
      deps.forEach(dep => {
        const version = pkg.dependencies[dep];
        md += `- \`${dep}\` ${version}\n`;
      });
      md += `\n`;
    }

    if (devDeps.length > 0) {
      md += `**Dev Dependencies (${devDeps.length}):**\n`;
      devDeps.forEach(dep => {
        const version = pkg.devDependencies[dep];
        md += `- \`${dep}\` ${version}\n`;
      });
      md += `\n`;
    }

    md += `---\n\n`;
  });

  md += `## All External Dependencies\n\nComplete list of third-party packages.\n\n`;

  md += `| Package | Version | Type | Used By |\n`;
  md += `|---------|---------|------|--------|\n`;

  externalDeps.forEach(dep => {
    const type = dep.type === 'dependency' ? 'prod' : 'dev';
    const usedBy = dep.usedBy.length > 3
      ? `${dep.usedBy.slice(0, 3).join(', ')}...`
      : dep.usedBy.join(', ');
    md += `| \`${dep.name}\` | \`${dep.version}\` | ${type} | ${usedBy} |\n`;
  });

  if (rootPackage && rootPackage.engines) {
    md += `\n## Engine Requirements\n\n`;
    md += `| Engine | Version |\n`;
    md += `|--------|--------|\n`;
    Object.entries(rootPackage.engines).forEach(([engine, version]) => {
      md += `| ${engine} | \`${version}\` |\n`;
    });
  }

  md += `\n---\n\n**Source:** All \`package.json\` files in the workspace\n`;

  return md;
};

const main = () => {
  const config = parseArgs();
  log('Generating dependencies documentation...');

  try {
    const packageJsonFiles = findPackageJsonFiles(PROJECT_ROOT);

    const packages = packageJsonFiles.map(file => parsePackageJson(file));

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const markdown = generateMarkdown(packages);
    fs.writeFileSync(config.output, markdown, 'utf-8');

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Packages: ${packages.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
