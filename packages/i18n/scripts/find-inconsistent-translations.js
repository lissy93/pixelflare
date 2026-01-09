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
const LENGTH_THRESHOLD = 3.5; // Flag if translation is 3x longer/shorter (more lenient)

// Allowlist for legitimate identical translations
const IDENTICAL_ALLOWLIST = new Set([
  // Brand names
  'Pixelflare',
  'GitHub',
  'Cloudflare',
  'Alicia Sykes',
  // Technical terms
  'API',
  'CDN',
  'SSL/TLS',
  'TLS',
  'SSL',
  'DNS',
  'FAQ',
  'ID',
  'S3',
  'AWS',
  'URL',
  'HTTP',
  'HTTPS',
  'IP',
  'RGB',
  'RGBA',
  'EXIF',
  'NSFW',
  'AI',
  'CSV',
  'JSON',
  'WebP',
  'AVIF',
  'JPEG',
  'PNG',
  'GIF',
  'SVG',
  'HEIC',
  'BMP',
  'TIFF',
  // Technical values
  'AES-256-GCM',
  'sha256',
  // Common UI patterns that might be identical
  'OAuth',
  'Base64',
]);

// Load all message files
const enData = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'en.json'), 'utf8'));
const enKeys = Object.keys(enData).filter((k) => k !== '$schema');

const files = fs.readdirSync(MESSAGES_DIR).filter((f) => f.endsWith('.json') && f !== 'en.json');

function extractVariables(text) {
  const matches = text.match(/\{[^}]+\}/g);
  return matches ? matches.sort() : [];
}

function isAllowedIdentical(text) {
  // Allow if entire text is in allowlist
  if (IDENTICAL_ALLOWLIST.has(text)) return true;

  // Allow if text is very short (likely an abbreviation or technical term)
  if (text.length <= 3) return true;

  // Allow if text is only numbers, symbols, or formatting
  if (/^[\d\s\-_.,!?()\/]+$/.test(text)) return true;

  return false;
}

function checkTranslation(key, enValue, langValue) {
  const issues = [];

  // Check if identical to English (skip if allowlisted)
  if (enValue === langValue && !isAllowedIdentical(enValue)) {
    issues.push({ type: 'identical', key });
  }

  // Check length difference (more lenient threshold)
  const enLen = enValue.length;
  const langLen = langValue.length;
  const ratio = langLen / enLen;

  if (ratio > LENGTH_THRESHOLD || ratio < 1 / LENGTH_THRESHOLD) {
    issues.push({
      type: 'length',
      key,
      enLen,
      langLen,
      ratio: ratio.toFixed(2),
    });
  }

  // Check variables (CRITICAL - mismatches break functionality)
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

  // Check for suspicious patterns
  // 1. Repeated characters (likely typos)
  if (/(.)\1{3,}/.test(langValue)) {
    issues.push({ type: 'repeated_chars', key, value: langValue });
  }

  // 2. HTML/Markdown tags that might be untranslated
  const enTags = (enValue.match(/<[^>]+>/g) || []).sort();
  const langTags = (langValue.match(/<[^>]+>/g) || []).sort();
  if (JSON.stringify(enTags) !== JSON.stringify(langTags)) {
    issues.push({ type: 'html_tags', key, enTags, langTags });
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
        // Critical issues (break functionality)
        variables: issues.filter((i) => i.type === 'variables'),
        html_tags: issues.filter((i) => i.type === 'html_tags'),
        repeated_chars: issues.filter((i) => i.type === 'repeated_chars'),
        // Informational issues (quality checks)
        identical: issues.filter((i) => i.type === 'identical'),
        length: issues.filter((i) => i.type === 'length'),
      };
    }
  });

  const totalCritical = Object.values(results).reduce(
    (sum, r) => sum + r.variables.length + r.html_tags.length + r.repeated_chars.length,
    0
  );

  const totalInfo = Object.values(results).reduce(
    (sum, r) => sum + r.identical.length + r.length.length,
    0
  );

  return { results, totalCritical, totalInfo, totalIssues: totalCritical + totalInfo };
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  logger.info('Checking translation consistency...\n');

  const { results, totalCritical, totalInfo, totalIssues } = findInconsistentTranslations();
  const languages = Object.keys(results).sort();

  if (languages.length === 0) {
    logger.success('All translations are consistent!\n');
  } else {
    // Show critical issues first
    if (totalCritical > 0) {
      log(logger.color('\n🚨 CRITICAL ISSUES (will break functionality):\n', logger.colors.red));

      languages.forEach((lang) => {
        const { variables, html_tags, repeated_chars } = results[lang];
        const critical = variables.length + html_tags.length + repeated_chars.length;

        if (critical === 0) return;

        log(
          `\n${logger.color('🌐 ' + lang.toUpperCase(), logger.colors.bright)} (${critical} critical)`
        );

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

        if (html_tags.length > 0) {
          log(
            `\n  ${logger.color('HTML Tag Mismatches:', logger.colors.red)} ${html_tags.length} key(s)`
          );
          html_tags.slice(0, 3).forEach(({ key, enTags, langTags }) => {
            log(`    - ${key}`);
            log(`      EN: ${enTags.join(', ') || '(none)'}`);
            log(`      ${lang.toUpperCase()}: ${langTags.join(', ') || '(none)'}`);
          });
          if (html_tags.length > 3) {
            log(`    ... and ${html_tags.length - 3} more`);
          }
        }

        if (repeated_chars.length > 0) {
          log(
            `\n  ${logger.color('Repeated Characters (typos):', logger.colors.red)} ${repeated_chars.length} key(s)`
          );
          repeated_chars.forEach(({ key, value }) => {
            log(`    - ${key}: "${value}"`);
          });
        }
      });
    }

    // Show informational issues
    if (totalInfo > 0) {
      log(logger.color('\n\nℹ️  INFORMATIONAL (quality suggestions):\n', logger.colors.cyan));

      languages.forEach((lang) => {
        const { identical, length } = results[lang];
        const info = identical.length + length.length;

        if (info === 0) return;

        log(
          `\n${logger.color('🌐 ' + lang.toUpperCase(), logger.colors.bright)} (${info} suggestions)`
        );

        if (identical.length > 0) {
          log(
            `\n  ${logger.color('Identical to English:', logger.colors.yellow)} ${identical.length} key(s)`
          );
          identical.slice(0, 5).forEach(({ key }) => {
            log(`    - ${key}: "${enData[key]}"`);
          });
          if (identical.length > 5) {
            log(`    ... and ${identical.length - 5} more`);
          }
        }

        if (length.length > 0) {
          log(
            `\n  ${logger.color('Significant Length Differences:', logger.colors.yellow)} ${length.length} key(s)`
          );
          length.slice(0, 3).forEach(({ key, enLen, langLen, ratio }) => {
            log(`    - ${key}: EN=${enLen}, ${lang.toUpperCase()}=${langLen} (${ratio}x)`);
          });
          if (length.length > 3) {
            log(`    ... and ${length.length - 3} more`);
          }
        }
      });
    }

    // Summary
    log('\n' + '─'.repeat(60));
    if (totalCritical > 0) {
      log(
        `\n${logger.color('❌ ' + totalCritical + ' CRITICAL issue(s) found', logger.colors.red)}`
      );
    } else {
      log(`\n${logger.color('✅ No critical issues found', logger.colors.green)}`);
    }
    if (totalInfo > 0) {
      log(
        `${logger.color('ℹ️  ' + totalInfo + ' informational suggestion(s)', logger.colors.cyan)}`
      );
    }
    log(
      `\nTotal: ${totalIssues} across ${languages.length} locale${languages.length !== 1 ? 's' : ''}\n`
    );
  }
}
