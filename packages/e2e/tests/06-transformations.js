/**
 * Custom transformation tests (paid plans only).
 * Tests query parameter-based transformations.
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';
import { validateImage } from '../lib/image-validator.js';

/**
 * Transformation test cases.
 */
const transformTests = [
  { params: 'w=800&h=600', expected: { width: 800, height: 600 }, desc: 'Fixed dimensions' },
  { params: 'w=1000', expected: { width: 1000 }, desc: 'Width only' },
  { params: 'h=500', expected: { height: 500 }, desc: 'Height only' },
  { params: 'w=400&h=400&fit=cover', expected: { width: 400, height: 400 }, desc: 'Cover fit' },
  { params: 'w=300&h=300&fit=contain', expected: {}, desc: 'Contain fit' },
  { params: 'q=50', expected: {}, desc: 'Quality 50' },
  { params: 'blur=10', expected: {}, desc: 'Blur effect' },
  { params: 'r=90', expected: {}, desc: 'Rotate 90°' },
  { params: 'sat=1.5', expected: {}, desc: 'Saturation boost' },
  { params: 'w=600&h=400&fit=cover&q=85&blur=5', expected: { width: 600, height: 400 }, desc: 'Complex transform' },
];

/**
 * Tests a custom transformation with retries.
 */
async function testTransformation(image, test, testConfig) {
  const { username } = config;
  const url = `${config.apiUrl}/${username}/${image.album}/${image.filename}?${test.params}`;

  const delays = config.allowAsyncRetry ? [0, ...config.asyncRetryDelays] : [0];
  const maxAttempts = delays.length;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }

    try {
      const response = await api.fetchImage(url);

      // Validate dimensions if specified
      if (test.expected.width || test.expected.height) {
        const validation = await validateImage(response.buffer, test.expected, 5);

        if (!validation.valid) {
          // If retries disabled or last attempt, fail
          if (!config.allowAsyncRetry || attempt === maxAttempts - 1) {
            logger.fail(`      ${test.desc}: dimension mismatch`, true);
            testResults.addFailure(`Transform ${test.desc}`, 'Dimension mismatch');
            return false;
          }

          // Retry
          logger.retry(`      ${test.desc}: processing, retrying in ${delays[attempt + 1] / 1000}s...`);
          continue;
        }
      }

      logger.success(`      ${test.desc}: ✓`, true);
      testResults.addPass(`Transform ${test.desc}`);
      return true;

    } catch (err) {
      // 402 Payment Required means free plan
      if (err.status === 402) {
        logger.skip(`      ${test.desc}: requires paid plan`, true);
        testResults.addSkip(`Transform ${test.desc}`, 'Requires paid plan');
        return null; // null = skipped
      }

      // Retry if enabled
      if (config.allowAsyncRetry && attempt < maxAttempts - 1) {
        logger.retry(`      ${test.desc}: ${err.message}, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.fail(`      ${test.desc}: ${err.message}`, true);
      testResults.addFailure(`Transform ${test.desc}`, err.message);
      return false;
    }
  }

  return false;
}

/**
 * Runs custom transformation tests.
 */
export async function run(testConfig) {
  logger.phase(6, 'Custom Transformations');

  const { isPaid } = testConfig;

  if (!isPaid) {
    logger.warn('Skipping custom transformation tests (free plan detected)');
    logger.info('  Set TEST_CUSTOM_TRANSFORMS=true to force test anyway');
    return { skipped: true };
  }

  const images = context.getImages();

  if (images.length === 0) {
    logger.warn('No images to test');
    return;
  }

  logger.step('Testing custom transformations');

  const testImage = images[0];
  logger.info(`Testing on: ${testImage.filename}`);

  let successCount = 0;
  let failureCount = 0;
  let skippedCount = 0;

  for (const test of transformTests) {
    const result = await testTransformation(testImage, test, testConfig);

    if (result === true) successCount++;
    else if (result === false) failureCount++;
    else if (result === null) skippedCount++;
  }

  logger.divider();
  logger.summaryRow('Transform tests passed', `${successCount}/${transformTests.length}`);

  if (skippedCount > 0) {
    logger.warn(`${skippedCount} tests skipped (requires paid plan)`);
    return { skipped: true, reason: 'free_plan' };
  }

  logger.success('Custom transformation testing complete');

  return { successCount, failureCount, skippedCount };
}
