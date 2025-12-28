#!/usr/bin/env node
/**
 * Find keys in en.json that are missing translations in other languages
 * Shows which keys need to be translated for each language
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { log, logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MESSAGES_DIR = path.join(__dirname, '../messages');

// Load all message files
const files = fs.readdirSync(MESSAGES_DIR).filter((f) => f.endsWith('.json') && f !== 'en.json');

// Load English keys (source of truth)
const enData = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'en.json'), 'utf8'));
const enKeys = new Set(Object.keys(enData).filter((k) => k !== '$schema'));

export function findMissingTranslations() {
  const results = {};

  files.forEach((file) => {
    const lang = file.replace('.json', '');
    const data = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, file), 'utf8'));
    const translatedKeys = new Set(Object.keys(data).filter((k) => k !== '$schema'));

    const missing = [...enKeys].filter((k) => !translatedKeys.has(k));

    if (missing.length > 0) {
      results[lang] = {
        total: enKeys.size,
        translated: translatedKeys.size,
        missing: missing,
      };
    }
  });

  const totalMissing = Object.values(results).reduce((sum, r) => sum + r.missing.length, 0);
  const languages = Object.keys(results);

  return { results, totalMissing, totalKeys: enKeys.size, languageCount: files.length };
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  logger.info(
    `Checking translations for ${enKeys.size} keys across ${files.length} languages...\n`
  );

  const { results, totalMissing } = findMissingTranslations();
  const languages = Object.keys(results).sort();

  if (languages.length === 0) {
    logger.success('All languages have complete translations!\n');
  } else {
    log('Translation Coverage:\n');

    languages.forEach((lang) => {
      const { total, translated, missing } = results[lang];
      const percent = ((translated / total) * 100).toFixed(1);

      log(`🌐 ${lang.toUpperCase()}: ${translated}/${total} (${percent}%)`);
      log(`   Missing ${missing.length} key(s)\n`);
    });

    log('Missing Keys by Language:\n');

    languages.forEach((lang) => {
      const { missing } = results[lang];

      log(`${lang.toUpperCase()}:`);

      const grouped = {};
      missing.forEach((key) => {
        const prefix = key.split('_')[0];
        if (!grouped[prefix]) grouped[prefix] = [];
        grouped[prefix].push(key);
      });

      Object.keys(grouped)
        .sort()
        .forEach((prefix) => {
          const count = grouped[prefix].length;
          if (count <= 5) {
            grouped[prefix].forEach((key) => log(`  - ${key}`));
          } else {
            log(`  - ${prefix}_* (${count} keys)`);
          }
        });

      log('');
    });

    log(
      `❌ ${totalMissing} missing translation${totalMissing !== 1 ? 's' : ''} across ${languages.length} locale${languages.length !== 1 ? 's' : ''}\n`
    );
  }
}
