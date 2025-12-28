#!/usr/bin/env node
/**
 * Find inconsistent translations across languages
 * Checks for length differences, variable mismatches, and identical translations
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { log, logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MESSAGES_DIR = path.join(__dirname, '../messages');
const LENGTH_THRESHOLD = 0.5; // Flag if translation is 50% longer/shorter

// Load all message files
const enData = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'en.json'), 'utf8'));
const enKeys = Object.keys(enData).filter((k) => k !== '$schema');

const files = fs.readdirSync(MESSAGES_DIR).filter((f) => f.endsWith('.json') && f !== 'en.json');

function extractVariables(text) {
  const matches = text.match(/\{[^}]+\}/g);
  return matches ? matches.sort() : [];
}

function checkTranslation(key, enValue, langValue) {
  const issues = [];

  // Check if identical to English
  if (enValue === langValue) {
    issues.push({ type: 'identical', key });
  }

  // Check length difference
  const enLen = enValue.length;
  const langLen = langValue.length;
  const ratio = langLen / enLen;

  if (ratio > 1 + LENGTH_THRESHOLD || ratio < 1 - LENGTH_THRESHOLD) {
    issues.push({
      type: 'length',
      key,
      enLen,
      langLen,
      ratio: ratio.toFixed(2),
    });
  }

  // Check variables
  const enVars = extractVariables(enValue);
  const langVars = extractVariables(langValue);

  const missingVars = enVars.filter((v) => !langVars.includes(v));
  const extraVars = langVars.filter((v) => !enVars.includes(v));

  if (missingVars.length > 0 || extraVars.length > 0) {
    issues.push({
      type: 'variables',
      key,
      missingVars,
      extraVars,
    });
  }

  return issues;
}

export function findInconsistentTranslations() {
  const results = {};

  files.forEach((file) => {
    const lang = file.replace('.json', '');
    const data = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, file), 'utf8'));
    const issues = [];

    Object.keys(data).forEach((key) => {
      if (key === '$schema' || !enData[key]) return;

      const translationIssues = checkTranslation(key, enData[key], data[key]);
      issues.push(...translationIssues);
    });

    if (issues.length > 0) {
      results[lang] = {
        identical: issues.filter((i) => i.type === 'identical'),
        length: issues.filter((i) => i.type === 'length'),
        variables: issues.filter((i) => i.type === 'variables'),
      };
    }
  });

  const totalIssues = Object.values(results).reduce(
    (sum, r) => sum + r.identical.length + r.length.length + r.variables.length,
    0
  );

  return { results, totalIssues };
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  logger.info('Checking translation consistency...\n');

  const { results, totalIssues } = findInconsistentTranslations();
  const languages = Object.keys(results).sort();

  if (languages.length === 0) {
    logger.success('All translations are consistent!\n');
  } else {
    languages.forEach((lang) => {
      const { identical, length, variables } = results[lang];
      const total = identical.length + length.length + variables.length;

      log(`\n${logger.color('🌐 ' + lang.toUpperCase(), logger.colors.bright)} (${total} issues)`);

      if (identical.length > 0) {
        log(
          `\n  ${logger.color('Identical to English:', logger.colors.yellow)} ${identical.length} key(s)`
        );
        identical.slice(0, 10).forEach(({ key }) => {
          log(`    - ${key}: "${enData[key]}"`);
        });
        if (identical.length > 10) {
          log(`    ... and ${identical.length - 10} more`);
        }
      }

      if (variables.length > 0) {
        log(
          `\n  ${logger.color('Variable Mismatches:', logger.colors.red)} ${variables.length} key(s)`
        );
        variables.slice(0, 5).forEach(({ key, missingVars, extraVars }) => {
          log(`    - ${key}`);
          if (missingVars.length > 0) {
            log(`      Missing: ${missingVars.join(', ')}`);
          }
          if (extraVars.length > 0) {
            log(`      Extra: ${extraVars.join(', ')}`);
          }
        });
        if (variables.length > 5) {
          log(`    ... and ${variables.length - 5} more`);
        }
      }

      if (length.length > 0) {
        log(
          `\n  ${logger.color('Length Differences:', logger.colors.yellow)} ${length.length} key(s)`
        );
        length.slice(0, 5).forEach(({ key, enLen, langLen, ratio }) => {
          log(`    - ${key}: EN=${enLen}, ${lang.toUpperCase()}=${langLen} (${ratio}x)`);
        });
        if (length.length > 5) {
          log(`    ... and ${length.length - 5} more`);
        }
      }
    });

    log(
      `\n${totalIssues > 0 ? '❌' : '✅'} ${totalIssues} inconsistenc${totalIssues !== 1 ? 'ies' : 'y'} found across ${languages.length} locale${languages.length !== 1 ? 's' : ''}\n`
    );
  }
}
