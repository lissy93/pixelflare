#!/usr/bin/env node
/**
 * Find unused translation keys and orphaned keys in other locales
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { log, logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EN_JSON = path.join(__dirname, '../messages/en.json');
const MESSAGES_DIR = path.join(__dirname, '../messages');
const FRONTEND_DIR = path.join(__dirname, '../../frontend/src');

// Load all keys from en.json
const enData = JSON.parse(fs.readFileSync(EN_JSON, 'utf8'));
const allKeys = Object.keys(enData).filter((k) => k !== '$schema');

function findOrphanedKeys() {
  const files = fs.readdirSync(MESSAGES_DIR).filter((f) => f.endsWith('.json') && f !== 'en.json');

  const orphaned = {};

  files.forEach((file) => {
    const lang = file.replace('.json', '');
    const data = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, file), 'utf8'));
    const langKeys = Object.keys(data).filter((k) => k !== '$schema');

    const orphanedInLang = langKeys.filter((k) => !allKeys.includes(k));

    if (orphanedInLang.length > 0) {
      orphaned[lang] = orphanedInLang;
    }
  });

  return orphaned;
}

export function findUnusedKeys() {
  const unusedKeys = [];

  // Debug: Check if FRONTEND_DIR exists
  if (!fs.existsSync(FRONTEND_DIR)) {
    console.error(`ERROR: FRONTEND_DIR does not exist: ${FRONTEND_DIR}`);
  }

  // Check each key for usage in frontend
  // Keys are typically used as m.key_name, so we search for the key name with word boundary at the end only
  allKeys.forEach((key, index) => {
    try {
      const cmd = `grep -r "${key}\\b" "${FRONTEND_DIR}" --include="*.svelte" --include="*.ts" --include="*.js" 2>/dev/null`;
      execSync(cmd, { stdio: 'pipe' });
      // Key found - not unused
    } catch (err) {
      if (err.status === 1) {
        // grep found no matches
        unusedKeys.push(key);
      } else {
        // Some other error occurred
        console.error(`Error checking key "${key}":`, err.message);
      }
    }
  });

  const orphaned = findOrphanedKeys();
  const totalOrphaned = Object.values(orphaned).reduce((sum, keys) => sum + keys.length, 0);

  return { unusedKeys, orphaned, totalKeys: allKeys.length, totalOrphaned };
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  logger.info(`Checking ${allKeys.length} keys for usage...\n`);

  const { unusedKeys, orphaned, totalOrphaned } = findUnusedKeys();

  if (unusedKeys.length === 0 && totalOrphaned === 0) {
    logger.success('All translation keys are in use!\n');
  } else {
    if (unusedKeys.length > 0) {
      log(
        logger.color('Unused Keys in en.json:', logger.colors.yellow) + ` ${unusedKeys.length}\n`
      );

      const grouped = {};
      unusedKeys.forEach((key) => {
        const prefix = key.split('_')[0];
        if (!grouped[prefix]) grouped[prefix] = [];
        grouped[prefix].push(key);
      });

      Object.keys(grouped)
        .sort()
        .forEach((prefix) => {
          log(`${prefix}_*`);
          grouped[prefix].forEach((key) => log(`   - ${key}`));
          log('');
        });
    }

    if (totalOrphaned > 0) {
      log(
        logger.color('Orphaned Keys in Other Locales:', logger.colors.red) + ` ${totalOrphaned}\n`
      );

      Object.keys(orphaned)
        .sort()
        .forEach((lang) => {
          log(`🌐 ${lang.toUpperCase()}: ${orphaned[lang].length} orphaned key(s)`);
          orphaned[lang].forEach((key) => log(`   - ${key}`));
          log('');
        });
    }

    const totalIssues = unusedKeys.length + totalOrphaned;
    log(
      `${totalIssues > 0 ? '❌' : '✅'} ${unusedKeys.length} unused key${unusedKeys.length !== 1 ? 's' : ''}, ${totalOrphaned} orphaned key${totalOrphaned !== 1 ? 's' : ''}\n`
    );
  }
}
