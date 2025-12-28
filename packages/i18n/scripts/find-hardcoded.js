#!/usr/bin/env node
/**
 * Find hard-coded, untranslatable text in the frontend
 * Looks for user-facing strings that should use i18n
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { log, logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FRONTEND_DIR = path.join(__dirname, '../../frontend/src');
const SKIP_PATTERNS = [
  /^[a-z-_/]+$/i, // paths, classes, IDs
  /^https?:\/\//i, // URLs
  /^\d+$/, // numbers only
  /^[{}<>()[\]]+$/, // brackets/symbols only
  /^[a-z0-9-_]+\.(svg|png|jpg|jpeg|gif|webp)$/i, // filenames
  /^\/[a-z0-9/-]*$/i, // paths
  /void|Promise|string|number|boolean/i, // TypeScript types
  /^[a-z]+\s*\|\s*[a-z]+$/i, // Union types like "void | Promise"
];

const TEXT_PATTERNS = [
  // Text in template expressions: >{text}<
  />([^<>{]+)</g,
  // Text in attributes: title="text" placeholder="text"
  /(?:title|placeholder|alt|aria-label)=["']([^"']+)["']/gi,
];

function shouldSkip(text) {
  const trimmed = text.trim();
  if (trimmed.length < 3) return true;
  if (trimmed.startsWith('$') || trimmed.startsWith('@')) return true;
  if (trimmed.includes('=') || trimmed.includes(':')) return true;
  return SKIP_PATTERNS.some((p) => p.test(trimmed));
}

function findInFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const found = [];

  lines.forEach((line, idx) => {
    // Skip if line contains translation function
    if (line.includes('t(m.') || line.includes('{m.')) return;

    TEXT_PATTERNS.forEach((pattern) => {
      const matches = [...line.matchAll(pattern)];
      matches.forEach((match) => {
        const text = match[1];
        if (!shouldSkip(text) && /[A-Z]/.test(text)) {
          found.push({
            line: idx + 1,
            text: text.trim(),
            context: line.trim().substring(0, 80),
          });
        }
      });
    });
  });

  return found;
}

function scanDirectory(dir) {
  const results = {};

  function scan(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory() && entry.name !== 'node_modules') {
        scan(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.svelte')) {
        const matches = findInFile(fullPath);
        if (matches.length > 0) {
          const relativePath = path.relative(FRONTEND_DIR, fullPath);
          results[relativePath] = matches;
        }
      }
    }
  }

  scan(dir);
  return results;
}

export function findHardcoded() {
  const results = scanDirectory(FRONTEND_DIR);
  const files = Object.keys(results);
  const totalStrings = files.reduce((sum, file) => sum + results[file].length, 0);

  return { results, files, totalStrings };
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  logger.info('Scanning for hard-coded text in frontend...\n');

  const { results, files, totalStrings } = findHardcoded();

  if (files.length === 0) {
    logger.success('No hard-coded text found!\n');
  } else {
    files.forEach((file) => {
      log(`${file}`);
      results[file].forEach(({ line, text }) => {
        log(`   Line ${line}: "${text}"`);
      });
      log('');
    });

    log(
      `${totalStrings > 0 ? '❌' : '✅'} ${totalStrings} hard-coded string${totalStrings !== 1 ? 's' : ''} found across ${files.length} file${files.length !== 1 ? 's' : ''}\n`
    );
  }
}
