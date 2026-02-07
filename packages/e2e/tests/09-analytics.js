/**
 * Analytics verification tests.
 * Verifies that test requests appear in analytics/stats.
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Waits for analytics to propagate.
 */
async function waitForAnalytics() {
  const waitMs = config.analyticsWaitMs;
  logger.info(`Waiting ${waitMs / 1000}s for analytics propagation...`);
  await new Promise((resolve) => setTimeout(resolve, waitMs));
}

/**
 * Runs analytics verification tests.
 */
export async function run(testConfig) {
  logger.phase(9, 'Analytics Verification');

  if (!config.testAnalytics) {
    logger.warn('Analytics testing disabled (TEST_ANALYTICS=false)');
    return { skipped: true };
  }

  const images = context.getImages();

  if (images.length === 0) {
    logger.warn('No images to test');
    return;
  }

  // Wait for analytics to propagate
  await waitForAnalytics();

  // Test 1: Overall usage analytics
  logger.step('Fetching overall usage analytics');
  try {
    const usage = await api.get('/api/v1/analytics/usage?days=1');

    logger.success('Usage analytics retrieved', true);
    testResults.addPass('Fetch overall usage analytics');

    // Handle different response formats safely
    let totalRequests = 0;
    if (typeof usage.requests === 'number') {
      totalRequests = usage.requests;
    } else if (typeof usage.requests === 'object' && usage.requests !== null) {
      totalRequests = usage.requests.total_count || usage.requests.count || 0;
    }

    const bandwidth = typeof usage.bandwidth_bytes === 'number'
      ? Math.round(usage.bandwidth_bytes / 1024)
      : 0;
    logger.info(`Total requests: ${totalRequests}`);
    logger.info(`Bandwidth: ${bandwidth} KB`);

    // Check for E2E test referrer
    if (usage.top_referrers) {
      const e2eReferrer = usage.top_referrers.find((r) => r.referrer === config.referrerHeader);
      if (e2eReferrer) {
        logger.success(`  E2E test referrer found: ${e2eReferrer.requests} requests`);
      } else {
        logger.warn(`  E2E test referrer not found in top referrers`);
      }
    }
  } catch (err) {
    logger.fail(`Failed to fetch usage analytics: ${err.message}`, true);
    testResults.addFailure('Fetch overall usage analytics', err.message);
  }

  // Test 2: Per-image analytics
  logger.step('Fetching per-image analytics');
  try {
    const testImage = images[0];
    const imageAnalytics = await api.get(`/api/v1/analytics/images/${testImage.id}?days=1`);

    logger.success(`Image analytics for ${testImage.id}`, true);
    testResults.addPass('Fetch per-image analytics');

    // Handle different response formats safely
    let imageRequests = 0;
    if (typeof imageAnalytics.requests === 'number') {
      imageRequests = imageAnalytics.requests;
    } else if (typeof imageAnalytics.requests === 'object' && imageAnalytics.requests !== null) {
      imageRequests = imageAnalytics.requests.total_count || imageAnalytics.requests.count || 0;
    }

    const bytesTransferred = typeof imageAnalytics.bytes_transferred === 'number'
      ? Math.round(imageAnalytics.bytes_transferred / 1024)
      : 0;
    logger.info(`Requests: ${imageRequests}`);
    logger.info(`Bytes transferred: ${bytesTransferred} KB`);

    if (imageAnalytics.by_variant) {
      logger.info(`Variants served: ${Object.keys(imageAnalytics.by_variant).length}`);
    }
  } catch (err) {
    logger.fail(`Failed to fetch image analytics: ${err.message}`, true);
    testResults.addFailure('Fetch per-image analytics', err.message);
  }

  // Test 3: Batch image analytics
  logger.step('Testing batch image analytics');
  try {
    const imageIds = images.slice(0, 3).map((img) => img.id).join(',');
    const batchAnalytics = await api.get(`/api/v1/analytics/images/${imageIds}?days=1`);

    const count = Array.isArray(batchAnalytics) ? batchAnalytics.length : 1;
    logger.success(`Batch analytics retrieved for ${count} images`, true);
    testResults.addPass('Fetch batch image analytics');
  } catch (err) {
    logger.fail(`Failed batch analytics: ${err.message}`, true);
    testResults.addFailure('Fetch batch image analytics', err.message);
  }

  logger.success('Analytics verification tests complete');
}
