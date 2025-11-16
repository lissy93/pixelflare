#!/usr/bin/env node
/**
 * Watches for changes in translation files and rebuilds
 */

import { watch } from 'fs';
import { execSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

const colors = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  dim: '\x1b[2m',
};

function log(level, message) {
  const prefix = `${colors.cyan}[i18n]${colors.reset}`;
  const icons = {
    info: `${colors.cyan}ℹ${colors.reset}`,
    success: `${colors.green}✓${colors.reset}`,
    error: `${colors.red}✗${colors.reset}`,
    warn: `${colors.yellow}⚠${colors.reset}`,
    watch: `${colors.dim}◉${colors.reset}`,
  };
  console.log(`${prefix} ${icons[level]} ${message}`);
}

let debounceTimer = null;
let isBuilding = false;

function build() {
  if (isBuilding) return;
  isBuilding = true;

  log('info', 'Rebuilding translations...');
  try {
    execSync('pnpm run build', { cwd: rootDir, stdio: 'inherit' });
    log('success', 'Translations rebuilt successfully');
  } catch {
    log('error', 'Failed to rebuild translations');
  }
  isBuilding = false;
}

function debouncedBuild() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(build, 300);
}

// Initial build
build();

// Watch messages directory
const messagesDir = join(rootDir, 'messages');
log('watch', `Watching ${messagesDir}`);

watch(messagesDir, { recursive: true }, (eventType, filename) => {
  if (filename && filename.endsWith('.json')) {
    log('info', `Change detected: ${filename}`);
    debouncedBuild();
  }
});

// Watch languages.ts
const languagesFile = join(rootDir, 'src/languages.ts');
log('watch', `Watching ${languagesFile}`);

watch(languagesFile, () => {
  log('info', 'Change detected: languages.ts');
  debouncedBuild();
});

// Keep process running
process.stdin.resume();
log('info', 'Press Ctrl+C to stop watching');
