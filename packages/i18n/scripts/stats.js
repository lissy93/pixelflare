#!/usr/bin/env node
/**
 * Display i18n statistics overview
 * Shows a summary of all checks with color-coded status
 *
 * Usage:
 *   node stats.js           - Normal output with colors
 *   node stats.js --markdown - Compact markdown output for CI
 */

import { findHardcoded } from './find-hardcoded.js';
import { findInvalidKeys } from './find-invalid-keys.js';
import { findUnusedKeys } from './find-unused-keys.js';
import { findMissingTranslations } from './find-missing-translations.js';
import { findInconsistentTranslations } from './find-inconsistent-translations.js';
import { log, logger } from './logger.js';

// Quality gates
const QUALITY_GATES = {
  minTranslationCoverage: 80, // Error if overall coverage < 80%
  suggestTranslationCoverage: 90,
  minLanguageCoverage: 20, // Error if any language < 20%
};

const issues = { warnings: [], errors: [] };
const isMarkdown = process.argv.includes('--markdown');

if (!isMarkdown) {
  logger.title('🌐 i18n Statistics Overview');
  logger.line();
}

// 1. Hard-coded strings (WARNING)
const { totalStrings, files: hardcodedFiles } = findHardcoded();
const hardcodedStatus = totalStrings === 0 ? '✅' : '⚠️';
const hardcodedColor = totalStrings === 0 ? logger.colors.green : logger.colors.yellow;
if (!isMarkdown) {
  log(
    `${hardcodedStatus} Hard-coded Strings: ${logger.color(totalStrings, hardcodedColor)} across ${logger.number(hardcodedFiles.length)} files`
  );
}
if (totalStrings > 0)
  issues.warnings.push('Hard-coded strings found. Run `npm run check:hardcoded` for details.');

// 2. Invalid keys (ERROR)
const { totalInvalid, files: invalidFiles } = findInvalidKeys();
const invalidStatus = totalInvalid === 0 ? '✅' : '❌';
const invalidColor = totalInvalid === 0 ? logger.colors.green : logger.colors.red;
if (!isMarkdown) {
  log(
    `${invalidStatus} Invalid Keys: ${logger.color(totalInvalid, invalidColor)} in ${logger.number(invalidFiles.length)} files`
  );
}
if (totalInvalid > 0)
  issues.errors.push(
    'Invalid translation keys found. Run `npm run check:invalid-keys` for details.'
  );

// 3. Unused & orphaned keys (ERROR)
const { unusedKeys, totalOrphaned, totalKeys } = findUnusedKeys();
const unusedCount = unusedKeys.length;
const totalUnusedIssues = unusedCount + totalOrphaned;
const unusedStatus = totalUnusedIssues === 0 ? '✅' : '❌';
const unusedColor = totalUnusedIssues === 0 ? logger.colors.green : logger.colors.red;
if (!isMarkdown) {
  log(
    `${unusedStatus} Unused/Orphaned Keys: ${logger.color(unusedCount, unusedColor)} unused, ${logger.color(totalOrphaned, unusedColor)} orphaned`
  );
}
if (totalUnusedIssues > 0)
  issues.errors.push('Unused or orphaned keys found. Run `npm run check:unused-keys` for details.');

// 4. Translation consistency (ERROR for critical, WARNING for informational)
const { totalCritical, totalInfo } = findInconsistentTranslations();
let consistencyStatus = '✅';
let consistencyColor = logger.colors.green;
let consistencyMessage = 'No issues';

if (totalCritical > 0) {
  consistencyStatus = '❌';
  consistencyColor = logger.colors.red;
  consistencyMessage = `${totalCritical} critical, ${totalInfo} suggestions`;
  issues.errors.push(
    `${totalCritical} critical translation consistency issues found. Run \`npm run check:consistency\` for details.`
  );
} else if (totalInfo > 0) {
  consistencyStatus = '⚠️';
  consistencyColor = logger.colors.yellow;
  consistencyMessage = `${totalInfo} suggestions`;
  issues.warnings.push(
    `${totalInfo} translation quality suggestions. Run \`npm run check:consistency\` for details.`
  );
}

if (!isMarkdown) {
  log(
    `${consistencyStatus} Translation Consistency: ${logger.color(consistencyMessage, consistencyColor)}`
  );
}

// 5. Missing translations (WARNING or ERROR based on quality gates)
const { totalMissing, languageCount, results, totalKeys: enTotalKeys } = findMissingTranslations();

let missingStatus = '✅';
let missingColor = logger.colors.green;

if (totalMissing > 0) {
  // Calculate overall coverage across all languages
  const totalTranslated = Object.values(results).reduce((sum, r) => sum + r.translated, 0);
  const totalPossible = Object.values(results).length * enTotalKeys;
  const overallCoverage = (totalTranslated / totalPossible) * 100;

  // Check if any language is critically low
  const criticallyLow = Object.values(results).some((r) => {
    const coverage = (r.translated / r.total) * 100;
    return coverage < QUALITY_GATES.minLanguageCoverage;
  });

  // Determine severity
  if (overallCoverage < QUALITY_GATES.minTranslationCoverage || criticallyLow) {
    missingStatus = '❌';
    missingColor = logger.colors.red;
    issues.errors.push(
      'Critical missing translations (below quality gates). Run `npm run check:missing-translations` for details.'
    );
  } else {
    missingStatus = '⚠️';
    missingColor = logger.colors.yellow;
    issues.warnings.push(
      'Missing translations found. Run `npm run check:missing-translations` for details.'
    );
  }
}

if (!isMarkdown) {
  log(
    `${missingStatus} Missing Translations: ${logger.color(totalMissing, missingColor)} across ${logger.number(languageCount)} locales`
  );

  // Language-specific breakdown
  if (Object.keys(results).length > 0) {
    log('\n' + logger.color('Language Coverage:', logger.colors.bold));
    Object.keys(results)
      .sort()
      .forEach((lang) => {
        const { translated, total } = results[lang];
        const percent = ((translated / total) * 100).toFixed(1);
        const percentColor =
          percent < 10
            ? logger.colors.red
            : percent < 50
              ? logger.colors.yellow
              : logger.colors.green;
        log(
          `  ${logger.color('•', logger.colors.gray)} ${lang.toUpperCase()}: ${logger.color(percent + '%', percentColor)} (${translated}/${total})`
        );
      });
  }

  log('');
  logger.line();
}

// Final summary
if (isMarkdown) {
  // Markdown output for CI
  console.log('| Check | Status | Details |');
  console.log('|-------|--------|---------|');
  console.log(
    `| Hard-coded Strings | ${hardcodedStatus} | ${totalStrings} in ${hardcodedFiles.length} files |`
  );
  console.log(`| Invalid Keys | ${invalidStatus} | ${totalInvalid} in ${invalidFiles.length} files |`);
  console.log(
    `| Unused/Orphaned Keys | ${unusedStatus} | ${unusedCount} unused, ${totalOrphaned} orphaned |`
  );
  console.log(`| Translation Consistency | ${consistencyStatus} | ${consistencyMessage} |`);
  console.log(`| Missing Translations | ${missingStatus} | ${totalMissing} across ${languageCount} locales |`);
  console.log('');
  console.log('**Language Coverage:**');
  Object.keys(results)
    .sort()
    .forEach((lang) => {
      const { translated, total } = results[lang];
      const percent = ((translated / total) * 100).toFixed(1);
      const statusMoji =
        Number(percent) > QUALITY_GATES.suggestTranslationCoverage
          ? '✅'
          : Number(percent) < QUALITY_GATES.minLanguageCoverage
        ? '❌'
        : '⚠️';
      console.log(`- ![${lang}](https://flagcdn.com/16x12/${lang}.png) - ${percent}% ${statusMoji}`);
    });
  process.exit(0);
} else {
  // Normal colored output
  if (issues.errors.length > 0) {
    log(logger.color('\n❌ Errors found:', logger.colors.red));
    issues.errors.forEach((msg) => log(`  - ${msg}`));
    if (issues.warnings.length > 0) {
      log(logger.color('\n⚠️  Warnings:', logger.colors.yellow));
      issues.warnings.forEach((msg) => log(`  - ${msg}`));
    }
    log('');
    process.exit(1);
  } else if (issues.warnings.length > 0) {
    log(logger.color('\n⚠️  Warnings found:', logger.colors.yellow));
    issues.warnings.forEach((msg) => log(`  - ${msg}`));
    log('');
    process.exit(0);
  } else {
    log(logger.color('\n✅ All checks passed!', logger.colors.green));
    process.exit(0);
  }
}
