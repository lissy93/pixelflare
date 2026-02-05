/**
 * Image serving tests across all URL patterns and variants.
 * Core functionality test: validates CDN serving works correctly.
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';
import { validateImage, validateImageHeaders, validateVariant } from '../lib/image-validator.js';
import { getMimeType } from '../lib/image-generator.js';

const PRESET_VARIANTS = ['w128', 'w256', 'w512', 'w1024', 'w1536', 'w2048', 'thumb', 'og-image'];

/**
 * Builds URL patterns for an image.
 */
function buildUrls(image, testConfig) {
  const { username } = config;
  const { settings } = testConfig;

  const urls = {
    fullPath: `${config.apiUrl}/${username}/${image.album}/${image.filename}`,
    shortId: `${config.apiUrl}/i/${image.id}`,
  };

  // Add custom domain URLs if configured (test regardless of embed_use_custom_domain setting)
  if (settings.embed_custom_domain) {
    const customDomain = settings.embed_custom_domain;
    urls.customFullPath = `https://${customDomain}/${image.album}/${image.filename}`;
    urls.customShortId = `https://${customDomain}/${image.id}`;
  }

  return urls;
}

/**
 * Tests a single URL for original image serving.
 */
async function testOriginalServing(url, image, urlType) {
  try {
    const response = await api.fetchImage(url);

    // Validate headers
    const headerValidation = validateImageHeaders(response.headers, {
      contentType: getMimeType(image.originalFormat),
      cacheControl: 'public',
    });

    if (!headerValidation.valid) {
      for (const error of headerValidation.errors) {
        logger.warn(`    ${error}`);
      }
    }

    // Validate image content
    const imageValidation = await validateImage(response.buffer, {
      format: image.originalFormat,
      width: image.originalWidth,
      height: image.originalHeight,
    });

    if (!imageValidation.valid) {
      logger.fail(`    ${urlType} validation failed`);
      for (const error of imageValidation.errors) {
        logger.detail(`      ${error}`);
      }
      testResults.addFailure(`${urlType} (${image.filename})`, imageValidation.errors.join('; '));
      throw new Error(`Image validation failed for ${urlType}`);
    }

    logger.success(`    ${urlType}: ✓ (${imageValidation.actual.width}x${imageValidation.actual.height}, ${imageValidation.actual.format})`, true);
    testResults.addPass(`${urlType} (${image.filename})`);

    return true;
  } catch (err) {
    logger.fail(`    ${urlType}: ${err.message}`);
    testResults.addFailure(`${urlType} (${image.filename})`, err.message);
    throw err;
  }
}

/**
 * Tests a variant URL with retries for async generation.
 */
async function testVariantServing(url, variant, image, urlType) {
  const delays = config.allowAsyncRetry ? [0, ...config.asyncRetryDelays] : [0];
  const maxAttempts = delays.length;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }

    try {
      const response = await api.fetchImage(url);

      // Validate image matches variant specs
      const variantValidation = await validateVariant(
        response.buffer,
        variant,
        image.originalWidth,
        image.originalHeight
      );

      if (!variantValidation.valid) {
        // If retries disabled or last attempt, fail
        if (!config.allowAsyncRetry || attempt === maxAttempts - 1) {
          logger.fail(`    ${urlType} (${variant}) validation failed`, true);
          for (const error of variantValidation.errors) {
            logger.detail(`      ${error}`);
          }
          testResults.addFailure(`${urlType} (${variant})`, variantValidation.errors.join('; '));
          return false; // Don't throw, just return false
        }

        // Retry
        logger.retry(`    ${urlType} (${variant}): returned original, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.success(`    ${urlType} (${variant}): ✓ (${variantValidation.actual.width}x${variantValidation.actual.height})`, true);
      testResults.addPass(`${urlType} (${variant})`);
      return true;

    } catch (err) {
      // Variant might not be ready yet (status 202), which is acceptable
      if (err.status === 202 || err.status === 404) {
        if (config.allowAsyncRetry && attempt < maxAttempts - 1) {
          logger.retry(`    ${urlType} (${variant}): not ready, retrying in ${delays[attempt + 1] / 1000}s...`);
          continue;
        }
        logger.skip(`    ${urlType} (${variant}): still pending`, true);
        testResults.addSkip(`${urlType} (${variant})`, 'Async generation pending');
        return false;
      }

      // Other errors - retry if enabled
      if (config.allowAsyncRetry && attempt < maxAttempts - 1) {
        logger.retry(`    ${urlType} (${variant}): ${err.message}, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.fail(`    ${urlType} (${variant}): ${err.message}`, true);
      testResults.addFailure(`${urlType} (${variant})`, err.message);
      return false; // Don't throw, just return false
    }
  }

  return false;
}

/**
 * Tests all URL patterns for a single image.
 */
async function testImageServing(image, testConfig) {
  const urls = buildUrls(image, testConfig);

  logger.info(`Testing: ${image.filename} (ID: ${image.id})`);

  // Test original serving on all URL patterns
  await testOriginalServing(urls.fullPath, image, 'Full path');
  await testOriginalServing(urls.shortId, image, 'Short ID');

  if (urls.customFullPath) {
    await testOriginalServing(urls.customFullPath, image, 'Custom domain (full)');
  }

  if (urls.customShortId) {
    await testOriginalServing(urls.customShortId, image, 'Custom domain (short)');
  }

  return true;
}

/**
 * Tests preset variants for a sample of images.
 */
async function testPresetVariants(images, testConfig) {
  logger.step('Testing preset variants');

  // Test variants on first 3 images to save time
  const samplesToTest = images.slice(0, 3);

  for (const image of samplesToTest) {
    logger.info(`Testing variants for: ${image.filename}`);

    const urls = buildUrls(image, testConfig);
    const baseUrl = urls.fullPath;

    for (const variant of PRESET_VARIANTS) {
      const variantUrl = `${baseUrl}/${variant}`;

      try {
        await testVariantServing(variantUrl, variant, image, 'Full path');
      } catch (err) {
        // Error already logged and tracked in testVariantServing
        // Don't fail the entire test suite for variant failures
      }
    }
  }

  logger.success('Preset variant testing complete');
}

/**
 * Runs all serving tests.
 */
export async function run(testConfig) {
  logger.phase(4, 'Image Serving (URL Patterns & Variants)');

  const images = context.getImages();

  if (images.length === 0) {
    logger.warn('No images to test');
    return;
  }

  logger.step(`Testing original image serving on all URL patterns`);

  let successCount = 0;
  let failureCount = 0;

  for (const image of images) {
    try {
      await testImageServing(image, testConfig);
      successCount++;
    } catch (err) {
      logger.error(`  Failed: ${image.filename} - ${err.message}`);
      failureCount++;
    }
  }

  logger.divider();
  logger.summaryRow('Original serving tests', `${successCount}/${images.length} passed`);

  if (failureCount > 0) {
    throw new Error(`${failureCount} images failed serving tests`);
  }

  // Test preset variants
  await testPresetVariants(images, testConfig);

  return { successCount, failureCount };
}
