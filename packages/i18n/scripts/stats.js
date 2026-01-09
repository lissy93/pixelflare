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

// Helper to add check result
const addCheck = (count, type, message, cmd) => {
  if (count > 0) issues[type].push(`${message}. Run \`npm run ${cmd}\` for details.`);
};

if (!isMarkdown) {
  logger.title('🌐 i18n Statistics Overview');
  logger.line();
}

// 1. Hard-coded strings (WARNING)
const { totalStrings, files: hardcodedFiles } = findHardcoded();
const hardcodedStatus = totalStrings === 0 ? '✅' : '⚠️';
if (!isMarkdown) {
  const color = totalStrings === 0 ? logger.colors.green : logger.colors.yellow;
  log(
    `${hardcodedStatus} Hard-coded Strings: ${logger.color(totalStrings, color)} across ${logger.number(hardcodedFiles.length)} files`
  );
}
addCheck(totalStrings, 'warnings', 'Hard-coded strings found', 'check:hardcoded');

// 2. Invalid keys (ERROR)
const { totalInvalid, files: invalidFiles } = findInvalidKeys();
const invalidStatus = totalInvalid === 0 ? '✅' : '❌';
if (!isMarkdown) {
  const color = totalInvalid === 0 ? logger.colors.green : logger.colors.red;
  log(
    `${invalidStatus} Invalid Keys: ${logger.color(totalInvalid, color)} in ${logger.number(invalidFiles.length)} files`
  );
}
addCheck(totalInvalid, 'errors', 'Invalid translation keys found', 'check:invalid-keys');

// 3. Unused & orphaned keys (ERROR)
const { unusedKeys, totalOrphaned } = findUnusedKeys();
const unusedCount = unusedKeys.length;
const totalUnusedIssues = unusedCount + totalOrphaned;
const unusedStatus = totalUnusedIssues === 0 ? '✅' : '❌';
if (!isMarkdown) {
  const color = totalUnusedIssues === 0 ? logger.colors.green : logger.colors.red;
  log(
    `${unusedStatus} Unused/Orphaned Keys: ${logger.color(unusedCount, color)} unused, ${logger.color(totalOrphaned, color)} orphaned`
  );
}
addCheck(totalUnusedIssues, 'errors', 'Unused or orphaned keys found', 'check:unused-keys');

// 4. Translation consistency (ERROR for critical, WARNING for informational)
const { totalCritical, totalInfo } = findInconsistentTranslations();
const hasCritical = totalCritical > 0;
const hasInfo = totalInfo > 0;
const consistencyStatus = hasCritical ? '❌' : hasInfo ? '⚠️' : '✅';
const consistencyMessage = hasCritical
  ? `${totalCritical} critical, ${totalInfo} suggestions`
  : hasInfo
    ? `${totalInfo} suggestions`
    : 'No issues';

if (!isMarkdown) {
  const color = hasCritical
    ? logger.colors.red
    : hasInfo
      ? logger.colors.yellow
      : logger.colors.green;
  log(`${consistencyStatus} Translation Consistency: ${logger.color(consistencyMessage, color)}`);
}

if (hasCritical) {
  issues.errors.push(
    `${totalCritical} critical translation consistency issues found. Run \`npm run check:consistency\` for details.`
  );
} else if (hasInfo) {
  issues.warnings.push(
    `${totalInfo} translation quality suggestions. Run \`npm run check:consistency\` for details.`
  );
}

// 5. Missing translations (WARNING or ERROR based on quality gates)
const { totalMissing, languageCount, results, totalKeys: enTotalKeys } = findMissingTranslations();

const getCoverage = (translated, total) => ((translated / total) * 100).toFixed(1);
const isCritical = (coverage) => coverage < QUALITY_GATES.minTranslationCoverage;

let missingStatus = '✅';
let missingColor = logger.colors.green;

if (totalMissing > 0) {
  const totalTranslated = Object.values(results).reduce((sum, r) => sum + r.translated, 0);
  const overallCoverage = getCoverage(totalTranslated, Object.values(results).length * enTotalKeys);
  const criticallyLow = Object.values(results).some((r) =>
    isCritical(getCoverage(r.translated, r.total))
  );

  if (isCritical(overallCoverage) || criticallyLow) {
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
        const percent = getCoverage(translated, total);
        const color =
          percent < 10
            ? logger.colors.red
            : percent < 50
              ? logger.colors.yellow
              : logger.colors.green;
        log(
          `  ${logger.color('•', logger.colors.gray)} ${lang.toUpperCase()}: ${logger.color(percent + '%', color)} (${translated}/${total})`
        );
      });
  }

  log('');
  logger.line();
}

// Output results
if (isMarkdown) {
  // Markdown table for CI
  const rows = [
    ['Hard-coded Strings', hardcodedStatus, `${totalStrings} in ${hardcodedFiles.length} files`],
    ['Invalid Keys', invalidStatus, `${totalInvalid} in ${invalidFiles.length} files`],
    ['Unused/Orphaned Keys', unusedStatus, `${unusedCount} unused, ${totalOrphaned} orphaned`],
    ['Translation Consistency', consistencyStatus, consistencyMessage],
    ['Missing Translations', missingStatus, `${totalMissing} across ${languageCount} locales`],
  ];

  console.log('| Check | Status | Details |');
  console.log('|-------|--------|---------|');
  rows.forEach(([check, status, details]) => console.log(`| ${check} | ${status} | ${details} |`));

  console.log('\n<details>');
  console.log('\n<summary>**Language Coverage:**</summary>');
  Object.keys(results)
    .sort()
    .forEach((lang) => {
      const { translated, total } = results[lang];
      const percent = getCoverage(translated, total);
      const statusMoji =
        Number(percent) >= QUALITY_GATES.suggestTranslationCoverage
          ? '✅'
          : Number(percent) < QUALITY_GATES.minLanguageCoverage
            ? '❌'
            : '⚠️';
      console.log(
        `- ![${lang}](https://flagcdn.com/16x12/${lang}.png) - ${percent}% ${statusMoji}`
      );
    });
  console.log('\n</details>');
  process.exit(0);
}

// Normal colored output
const hasErrors = issues.errors.length > 0;
const hasWarnings = issues.warnings.length > 0;

if (hasErrors || hasWarnings) {
  if (hasErrors) {
    log(logger.color('\n❌ Errors found:', logger.colors.red));
    issues.errors.forEach((msg) => log(`  - ${msg}`));
  }
  if (hasWarnings) {
    log(logger.color('\n⚠️  Warnings:', logger.colors.yellow));
    issues.warnings.forEach((msg) => log(`  - ${msg}`));
  }
  log('');
  process.exit(hasErrors ? 1 : 0);
}

log(logger.color('\n✅ All checks passed!', logger.colors.green));
process.exit(0);
