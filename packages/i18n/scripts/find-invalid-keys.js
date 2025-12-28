#!/usr/bin/env node
/**
 * Find translations using keys that don't exist in en.json
 * Scans for m.key_name usage where key_name is not defined
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { log, logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EN_JSON = path.join(__dirname, '../messages/en.json');
const FRONTEND_DIR = path.join(__dirname, '../../frontend/src');

// Load valid keys from en.json
const enData = JSON.parse(fs.readFileSync(EN_JSON, 'utf8'));
const validKeys = new Set(Object.keys(enData).filter((k) => k !== '$schema'));

// Find all m.key usages in a file
function findKeysInFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const found = [];

  // Pattern to match t(m.key_name) or {m.key_name}
  const patterns = [
    /t\(m\.([a-zA-Z0-9_]+)/g, // t(m.key)
    /\{m\.([a-zA-Z0-9_]+)\}/g, // {m.key}
  ];

  lines.forEach((line, idx) => {
    patterns.forEach((pattern) => {
      const matches = [...line.matchAll(pattern)];
      matches.forEach((match) => {
        const key = match[1];
        if (!validKeys.has(key)) {
          found.push({
            line: idx + 1,
            key,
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
      } else if (entry.isFile() && /\.(svelte|ts|js)$/.test(entry.name)) {
        const matches = findKeysInFile(fullPath);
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

export function findInvalidKeys() {
  const results = scanDirectory(FRONTEND_DIR);
  const files = Object.keys(results);
  const totalInvalid = files.reduce((sum, file) => sum + results[file].length, 0);

  return { results, files, totalInvalid };
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  logger.info('Scanning for invalid translation keys...\n');

  const { results, files, totalInvalid } = findInvalidKeys();

  if (files.length === 0) {
    logger.success('All translation keys are valid!\n');
  } else {
    files.forEach((file) => {
      log(`${file}`);
      results[file].forEach(({ line, key }) => {
        log(`   Line ${line}: m.${key} (not in en.json)`);
      });
      log('');
    });

    log(
      `❌ ${totalInvalid} invalid key${totalInvalid !== 1 ? 's' : ''} found in ${files.length} file${files.length !== 1 ? 's' : ''}\n`
    );
  }
}
