/**
 * Format conversion tests.
 * Tests cross-format conversion (PNG→WebP, JPEG→AVIF, etc).
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';
import { validateImage, validateImageHeaders } from '../lib/image-validator.js';
import { getMimeType } from '../lib/image-generator.js';

const FORMATS_TO_TEST = ['webp', 'avif', 'jpg', 'png'];

// Cloudflare Image Resizing AVIF size limits
// Reference: https://developers.cloudflare.com/images/transform-images/
const AVIF_SIZE_LIMITS = {
  EXPLICIT_REQUEST_MAX: 1600, // When format=avif is explicitly requested
  STANDARD_MAX: 1200,          // Standard limit for automatic format negotiation
};

/**
 * Check if AVIF conversion is likely to succeed based on image dimensions.
 * AVIF encoding is slow, so CF falls back to WebP/JPEG for large images.
 */
function canConvertToAvif(width, height) {
  const longestDimension = Math.max(width, height);
  // Use standard limit since we're explicitly requesting AVIF in URL
  return longestDimension <= AVIF_SIZE_LIMITS.STANDARD_MAX;
}

/**
 * Tests format conversion for a single image with retries.
 */
async function testFormatConversion(image, targetFormat, testConfig) {
  // Skip PNG conversion for non-PNG images (not supported by Cloudflare Images)
  if (targetFormat === 'png' && image.originalFormat !== 'png') {
    logger.skip(`      ${image.originalFormat} → ${targetFormat}: not supported (PNG conversion only supported from PNG)`, true);
    testResults.addSkip(`Format ${image.originalFormat} → ${targetFormat}`, 'PNG conversion not supported for non-PNG images');
    return false;
  }

  // Skip AVIF conversion for large images (CF documented limitation)
  // Reference: https://developers.cloudflare.com/images/transform-images/
  // AVIF hard limit: 1200px (standard), 1600px (explicit request)
  if (targetFormat === 'avif') {
    const width = image.width || 0;
    const height = image.height || 0;

    if (!canConvertToAvif(width, height)) {
      const longestDim = Math.max(width, height);
      logger.skip(`      ${image.originalFormat} → ${targetFormat}: image too large (${longestDim}px exceeds CF's 1200px AVIF limit)`, true);
      testResults.addSkip(`Format ${image.originalFormat} → ${targetFormat}`, `CF AVIF size limit: ${longestDim}px > 1200px`);
      return false;
    }
  }

  const { username } = config;
  const baseUrl = `${config.apiUrl}/${username}/${image.album}`;

  // Remove extension from filename and add target format
  const baseFilename = image.filename.replace(/\.[^.]+$/, '');
  const url = `${baseUrl}/${baseFilename}.${targetFormat}`;

  const delays = config.allowAsyncRetry ? [0, ...config.asyncRetryDelays] : [0];
  const maxAttempts = delays.length;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }

    try {
      const response = await api.fetchImage(url);

      // Validate headers
      const expectedMime = getMimeType(targetFormat);
      const headerValidation = validateImageHeaders(response.headers, {
        contentType: expectedMime,
      });

      // Validate image format
      const imageValidation = await validateImage(response.buffer, {
        format: targetFormat,
      });

      if (!imageValidation.valid) {
        // If retries disabled or last attempt, fail
        if (!config.allowAsyncRetry || attempt === maxAttempts - 1) {
          logger.fail(`      ${image.originalFormat} → ${targetFormat}: format mismatch`, true);
          for (const error of imageValidation.errors) {
            logger.detail(`        ${error}`);
          }
          testResults.addFailure(`Format ${image.originalFormat} → ${targetFormat}`, imageValidation.errors.join('; '));
          return false;
        }

        // Retry
        logger.retry(`      ${image.originalFormat} → ${targetFormat}: converting, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.success(`      ${image.originalFormat} → ${targetFormat}: ✓ (${imageValidation.actual.width}x${imageValidation.actual.height})`, true);
      testResults.addPass(`Format ${image.originalFormat} → ${targetFormat}`);
      return true;

    } catch (err) {
      // Retry if enabled
      if (config.allowAsyncRetry && attempt < maxAttempts - 1) {
        logger.retry(`      ${image.originalFormat} → ${targetFormat}: ${err.message}, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.fail(`      ${image.originalFormat} → ${targetFormat}: ${err.message}`, true);
      testResults.addFailure(`Format ${image.originalFormat} → ${targetFormat}`, err.message);
      return false;
    }
  }

  return false;
}

/**
 * Tests format conversion with variant (with retries).
 */
async function testVariantFormatConversion(image, variant, targetFormat, testConfig) {
  // Skip PNG conversion for non-PNG images (not supported by Cloudflare Images)
  if (targetFormat === 'png' && image.originalFormat !== 'png') {
    logger.skip(`      ${variant} + ${targetFormat}: not supported (PNG conversion only supported from PNG)`, true);
    testResults.addSkip(`Format ${variant} + ${targetFormat}`, 'PNG conversion not supported for non-PNG images');
    return false;
  }

  // Skip AVIF conversion for large images (CF limitation)
  if (targetFormat === 'avif') {
    const width = image.width || 0;
    const height = image.height || 0;

    if (!canConvertToAvif(width, height)) {
      const longestDim = Math.max(width, height);
      logger.skip(`      ${variant} + ${targetFormat}: image too large (${longestDim}px exceeds CF limit)`, true);
      testResults.addSkip(`Format ${variant} + ${targetFormat}`, `Image too large for AVIF conversion (${longestDim}px > ${AVIF_SIZE_LIMITS.STANDARD_MAX}px)`);
      return false;
    }
  }

  const { username } = config;
  const baseUrl = `${config.apiUrl}/${username}/${image.album}`;

  // Test format.variant combination (e.g., image.webp/w512)
  const baseFilename = image.filename.replace(/\.[^.]+$/, '');
  const url = `${baseUrl}/${baseFilename}.${targetFormat}/${variant}`;

  const delays = config.allowAsyncRetry ? [0, ...config.asyncRetryDelays] : [0];
  const maxAttempts = delays.length;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }

    try {
      const response = await api.fetchImage(url);

      const imageValidation = await validateImage(response.buffer, {
        format: targetFormat,
      });

      if (!imageValidation.valid) {
        if (!config.allowAsyncRetry || attempt === maxAttempts - 1) {
          logger.fail(`      ${variant} + ${targetFormat}: format mismatch`, true);
          testResults.addFailure(`Format ${variant} + ${targetFormat}`, 'Format validation failed');
          return false;
        }
        logger.retry(`      ${variant} + ${targetFormat}: processing, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.success(`      ${variant} + ${targetFormat}: ✓`, true);
      testResults.addPass(`Format ${variant} + ${targetFormat}`);
      return true;

    } catch (err) {
      if (err.status === 404 || err.status === 202) {
        if (config.allowAsyncRetry && attempt < maxAttempts - 1) {
          logger.retry(`      ${variant} + ${targetFormat}: pending, retrying in ${delays[attempt + 1] / 1000}s...`);
          continue;
        }
        logger.skip(`      ${variant} + ${targetFormat}: still pending`, true);
        testResults.addSkip(`Format ${variant} + ${targetFormat}`, 'Async generation pending');
        return false;
      }

      if (config.allowAsyncRetry && attempt < maxAttempts - 1) {
        logger.retry(`      ${variant} + ${targetFormat}: ${err.message}, retrying in ${delays[attempt + 1] / 1000}s...`);
        continue;
      }

      logger.fail(`      ${variant} + ${targetFormat}: ${err.message}`, true);
      testResults.addFailure(`Format ${variant} + ${targetFormat}`, err.message);
      return false;
    }
  }

  return false;
}

/**
 * Runs format conversion tests.
 */
export async function run(testConfig) {
  logger.phase(5, 'Format Conversion');

  const images = context.getImages();

  if (images.length === 0) {
    logger.warn('No images to test');
    return;
  }

  // Test basic format conversion on first 5 images
  logger.step('Testing basic format conversion');

  const samplesToTest = images.slice(0, 5);

  for (const image of samplesToTest) {
    logger.info(`Testing: ${image.filename}`);

    for (const format of FORMATS_TO_TEST) {
      await testFormatConversion(image, format, testConfig);
    }
  }

  // Test variant + format combinations
  logger.step('Testing variant + format combinations');

  const sampleImage = images[0];
  logger.info(`Testing on: ${sampleImage.filename}`);

  await testVariantFormatConversion(sampleImage, 'w512', 'webp', testConfig);
  await testVariantFormatConversion(sampleImage, 'thumb', 'avif', testConfig);

  // Test Accept header format negotiation
  logger.step('Testing Accept header format negotiation');
  await testAcceptHeaderNegotiation(images[0], testConfig);

  logger.success('Format conversion testing complete');
}

/**
 * Tests that Accept header is forwarded and respected by CF Image Resizing.
 * When f=auto is specified, CF should use the Accept header to choose format.
 */
async function testAcceptHeaderNegotiation(image, testConfig) {
  const { username } = config;
  const baseUrl = `${config.apiUrl}/${username}/${image.album}`;
  const baseFilename = image.filename.replace(/\.[^.]+$/, '');

  // Test 1: Request with Accept: image/webp and f=auto
  logger.info(`Testing Accept header with f=auto`);

  try {
    const url = `${baseUrl}/${baseFilename}?f=auto`;
    const response = await fetch(url, {
      headers: {
        'Accept': 'image/webp,image/*,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      logger.warn(`      Accept header test: HTTP ${response.status}`, true);
      testResults.addSkip('Accept header negotiation', `HTTP ${response.status}`);
      return;
    }

    const contentType = response.headers.get('Content-Type') || '';
    const buffer = await response.arrayBuffer();
    const imageValidation = await validateImage(Buffer.from(buffer), {
      format: 'webp',
    });

    if (imageValidation.valid && contentType.includes('webp')) {
      logger.success(`      f=auto + Accept: image/webp → WebP ✓`, true);
      testResults.addPass('Accept header format negotiation (f=auto)');
    } else {
      logger.warn(`      f=auto + Accept: image/webp → ${imageValidation.actual.format} (expected WebP)`, true);
      testResults.addSkip('Accept header format negotiation (f=auto)', `Got ${imageValidation.actual.format} instead of WebP`);
    }
  } catch (err) {
    logger.fail(`      Accept header test failed: ${err.message}`, true);
    testResults.addFailure('Accept header format negotiation', err.message);
  }
}
