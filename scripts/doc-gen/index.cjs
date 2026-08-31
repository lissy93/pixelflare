#!/usr/bin/env node
/**
 * Documentation Generation - Main Entry Point
 * > Orchestrates execution of all doc generators with colored output.
 * Inputs: Various (see individual scripts)
 * Outputs: Various (see individual scripts)
 */

const { execSync } = require('child_process');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../..');

// ANSI colors
const colors = {
  purple: '\x1b[35m',
  grey: '\x1b[90m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m'
};

// Documentation generators to run
const scripts = [
  { name: 'Terraform infrastructure', cmd: './scripts/doc-gen/terraform-docs.sh' },
  { name: 'Environment variables', cmd: 'node scripts/doc-gen/env-docs.cjs' },
  { name: 'Database schema', cmd: 'node scripts/doc-gen/database-docs.cjs' },
  { name: 'API endpoints', cmd: 'node scripts/doc-gen/api-docs.cjs' },
  { name: 'Configuration constants', cmd: 'node scripts/doc-gen/config-constants-docs.cjs' },
  { name: 'CLI commands', cmd: 'node scripts/doc-gen/cli-commands-docs.cjs' },
  { name: 'Queue schemas', cmd: 'node scripts/doc-gen/queue-schemas-docs.cjs' },
  { name: 'TypeScript types', cmd: 'node scripts/doc-gen/typescript-types-docs.cjs' },
  { name: 'Error codes', cmd: 'node scripts/doc-gen/error-codes-docs.cjs' },
  { name: 'Security configuration', cmd: 'node scripts/doc-gen/security-config-docs.cjs' },
  { name: 'Dependencies', cmd: 'node scripts/doc-gen/dependencies-docs.cjs' },
  { name: 'Components inventory', cmd: 'node scripts/doc-gen/components-inventory-docs.cjs' },
  { name: 'Licenses', cmd: 'node scripts/doc-gen/licenses-docs.cjs' }
];

const run = (script) => {
  console.log(`${colors.purple}Generating ${script.name}${colors.reset}`);

  try {
    const output = execSync(script.cmd, {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe']
    });

    // Print output in grey, indented
    if (output.trim()) {
      output.trim().split('\n').forEach(line => {
        console.log(`${colors.grey}  ${line}${colors.reset}`);
      });
    }

    console.log(`${colors.green}✓ Done! (${script.name})${colors.reset}\n`);
    return true;
  } catch (error) {
    // Print error output in grey, indented
    if (error.stdout && error.stdout.trim()) {
      error.stdout.trim().split('\n').forEach(line => {
        console.log(`${colors.grey}  ${line}${colors.reset}`);
      });
    }
    if (error.stderr && error.stderr.trim()) {
      error.stderr.trim().split('\n').forEach(line => {
        console.log(`${colors.grey}  ${line}${colors.reset}`);
      });
    }

    console.log(`${colors.yellow}✗ Failed (${script.name})${colors.reset}\n`);
    return false;
  }
};

// List the files what changed, so we know to commit them
const reportChanges = () => {
  let changed;
  try {
    changed = execSync('git status --porcelain -- packages/docs', {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe']
    }).trimEnd();
  } catch {
    return;
  }

  if (!changed) {
    console.log(`${colors.green}Docs are up to date, nothing to commit${colors.reset}\n`);
    return;
  }

  const files = changed.split('\n').map(line => line.slice(3));
  console.log(`${colors.yellow}${files.length} doc(s) changed, commit them:${colors.reset}`);
  files.forEach(file => console.log(`${colors.grey}  ${file}${colors.reset}`));
  console.log();
};

const main = () => {
  const results = scripts.map(run);
  const succeeded = results.filter(Boolean).length;
  const total = scripts.length;

  console.log(`${succeeded}/${total} doc gen scripts completed successfully\n`);

  // Format the docs package after all generators complete
  if (succeeded === total) {
    console.log(`${colors.purple}Formatting docs package${colors.reset}`);
    try {
      const output = execSync('pnpm --filter @pixflare/docs run format', {
        cwd: PROJECT_ROOT,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
      });

      if (output.trim()) {
        output.trim().split('\n').forEach(line => {
          console.log(`${colors.grey}  ${line}${colors.reset}`);
        });
      }

      console.log(`${colors.green}✓ Done! (Formatting)${colors.reset}\n`);
    } catch (error) {
      // Formatting errors are non-fatal
      console.log(`${colors.yellow}⚠ Warning: Formatting failed${colors.reset}`);
      if (error.stderr && error.stderr.trim()) {
        error.stderr.trim().split('\n').forEach(line => {
          console.log(`${colors.grey}  ${line}${colors.reset}`);
        });
      }
      console.log();
    }
  }

  reportChanges();

  process.exit(succeeded === total ? 0 : 1);
};

main();
