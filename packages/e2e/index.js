#!/usr/bin/env node
/**
 * The E2E Test Suite for Pixelflare CDN
 * Main orchestrator and entry point that runs all test phases
 */

import * as logger from './lib/logger.js';
import { COLORS } from './lib/logger.js';
import context from './lib/test-context.js';
import testResults from './lib/test-results.js';

// Import test modules
import * as publicEndpoints from './tests/00-public-endpoints.js';
import * as setup from './tests/01-setup.js';
import * as album from './tests/02-album.js';
import * as upload from './tests/03-upload.js';
import * as serving from './tests/04-serving.js';
import * as formats from './tests/05-formats.js';
import * as transformations from './tests/06-transformations.js';
import * as variants from './tests/07-variants.js';
import * as metadata from './tests/08-metadata.js';
import * as analytics from './tests/09-analytics.js';
import * as encryption from './tests/10-encryption.js';
import * as ai from './tests/11-ai.js';
import * as cleanup from './tests/99-cleanup.js';

/**
 * Test phases configuration.
 */
const testPhases = [
  { name: 'Public Endpoints', module: publicEndpoints, required: false },
  { name: 'Setup', module: setup, required: true },
  { name: 'Album', module: album, required: true },
  { name: 'Upload', module: upload, required: true },
  { name: 'Serving', module: serving, required: true },
  { name: 'Formats', module: formats, required: false },
  { name: 'Transformations', module: transformations, required: false },
  { name: 'Variants', module: variants, required: false },
  { name: 'Metadata', module: metadata, required: false },
  { name: 'Analytics', module: analytics, required: false },
  { name: 'Encryption', module: encryption, required: false },
  { name: 'AI', module: ai, required: false },
  { name: 'Cleanup', module: cleanup, required: true },
];

/**
 * Runs all test phases.
 */
async function runTests() {
  const startTime = Date.now();

  logger.raw('\n' + '='.repeat(60));
  logger.raw(`  ${COLORS.bright}PixelFlare CDN - E2E Test Suite${COLORS.reset}`);
  logger.raw('='.repeat(60) + '\n');

  const results = {
    passed: [],
    failed: [],
    skipped: [],
  };

  let testConfig = {};

  try {
    for (const phase of testPhases) {
      try {
        const result = await phase.module.run(testConfig);

        // Update test config with results from setup phase
        if (phase.name === 'Setup' && result) {
          testConfig = { ...testConfig, ...result };
        }

        // Track results
        if (result && result.skipped) {
          results.skipped.push(phase.name);
          logger.info(`${phase.name} phase skipped`);
        } else {
          results.passed.push(phase.name);
        }
      } catch (err) {
        results.failed.push({ name: phase.name, error: err.message });

        logger.error(`${phase.name} phase failed: ${err.message}`);

        if (process.env.DEBUG) {
          console.error(err);
        }

        // Stop on required phase failure
        if (phase.required && phase.name !== 'Cleanup') {
          logger.error('\nRequired phase failed, stopping tests');
          break;
        }
      }
    }
  } finally {
    // Always attempt cleanup, even if tests failed
    if (!results.passed.includes('Cleanup') && !results.failed.some((f) => f.name === 'Cleanup')) {
      logger.warn('Attempting cleanup after test failure...');
      try {
        await cleanup.run(testConfig);
        results.passed.push('Cleanup');
      } catch (cleanupErr) {
        results.failed.push({ name: 'Cleanup', error: cleanupErr.message });
        logger.error(`Cleanup failed: ${cleanupErr.message}`);
      }
    }
  }

  // Print final summary
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  const testSummary = testResults.getSummary();

  logger.raw('\n' + '='.repeat(70));
  logger.raw(`  ${COLORS.bright}Final Test Summary${COLORS.reset}`);
  logger.raw('='.repeat(70) + '\n');

  logger.summaryRow('Duration', `${duration}s`, true);
  logger.summaryRow(
    'Phases passed',
    `${results.passed.length}/${testPhases.length}`,
    results.failed.length === 0
  );
  logger.summaryRow('Phases failed', results.failed.length, results.failed.length === 0);
  logger.summaryRow('Phases skipped', results.skipped.length, true);
  logger.summaryRow('Individual tests passed', testSummary.passed, true);
  logger.summaryRow('Individual tests failed', testSummary.failed, testSummary.failed === 0);
  logger.summaryRow('Individual tests skipped', testSummary.skipped, true);

  logger.raw('');

  // Passed phases
  if (results.passed.length > 0) {
    logger.pass(`Passed Phases (${results.passed.length})`);
    results.passed.forEach((name) => logger.detail(`✓ ${name}`));
    logger.raw('');
  }

  // Skipped phases
  if (results.skipped.length > 0) {
    logger.skip(`Skipped Phases (${results.skipped.length})`);
    results.skipped.forEach((name) => logger.detail(`⊘ ${name}`));
    logger.raw('');
  }

  // Failed phases with details
  if (results.failed.length > 0) {
    logger.fail(`Failed Phases (${results.failed.length})`);
    results.failed.forEach((f) => {
      logger.error(`✗ ${f.name}`);
      logger.detail(`${f.error}`);
    });
    logger.raw('');
  }

  // Individual test failures (the important part!)
  const failures = testResults.getFailures();
  if (failures.length > 0) {
    logger.fail(`Failed Individual Tests (${failures.length})`);
    failures.forEach((f) => {
      logger.failBadge(`${f.test}`);
      if (f.error) {
        logger.detail(`${f.error}`);
      }
    });
    logger.raw('');
  }

  logger.raw('='.repeat(70) + '\n');

  // Exit with appropriate code based on BOTH phase failures AND individual test failures
  const hasIndividualFailures = testResults.hasFailures();
  const hasPhaseFailures = results.failed.length > 0;

  if (hasPhaseFailures || hasIndividualFailures) {
    // Check if only cleanup failed
    const onlyCleanupFailed =
      results.failed.length === 1 && results.failed[0].name === 'Cleanup' && !hasIndividualFailures;

    if (onlyCleanupFailed) {
      logger.warn('Tests passed but cleanup failed (manual cleanup required)');
      process.exit(2); // Partial failure
    } else {
      logger.error('Tests failed');
      process.exit(1); // Failure
    }
  } else {
    logger.success('All tests passed!');
    process.exit(0); // Success
  }
}

// Run tests
runTests().catch((err) => {
  logger.error(`Unexpected error: ${err.message}`);
  if (process.env.DEBUG) {
    console.error(err);
  }
  process.exit(1);
});
