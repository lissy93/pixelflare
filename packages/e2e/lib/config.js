/**
 * Configuration management for E2E tests.
 * Loads settings from environment variables with sensible defaults.
 */

// Load .env file from the e2e directory
import { config as loadEnv } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, '..', '.env');

loadEnv({ path: envPath });

const config = {
  // Required environment variables
  apiToken: process.env.PIXFLARE_API_TOKEN,

  // Optional - will be auto-detected from /api/v1/me if not provided
  username: process.env.PIXFLARE_USERNAME,

  // Optional environment variables with defaults
  apiUrl: process.env.PIXFLARE_API_URL || 'https://pixelflare.cc',

  // Test configuration
  testAlbumPrefix: process.env.TEST_ALBUM_PREFIX || 'e2e-test',
  testTag: process.env.TEST_TAG || 'e2e-test',
  referrerHeader: process.env.REFERRER_HEADER || 'E2E_TEST_ENV',

  // Retry configuration (for network errors)
  maxRetries: parseInt(process.env.MAX_RETRIES || '3', 10),
  retryBackoffMs: parseInt(process.env.RETRY_BACKOFF_MS || '1000', 10),

  // Variant/format retry configuration (for async generation)
  allowAsyncRetry: process.env.ALLOW_ASYNC_RETRY === 'true',
  asyncRetryCount: parseInt(process.env.ASYNC_RETRY_COUNT || '2', 10), // 2 retries = 3 attempts total
  asyncRetryDelays: (process.env.ASYNC_RETRY_DELAYS || '3000,10000').split(',').map(d => parseInt(d, 10)),

  // Test image settings
  testImageCount: parseInt(process.env.TEST_IMAGE_COUNT || '10', 10),

  // Optional feature flags (auto-detected from account settings)
  testCustomDomain: process.env.TEST_CUSTOM_DOMAIN !== 'false', // default true, check conditionally
  testAiClassification: process.env.TEST_AI_CLASSIFICATION === 'true',
  testEncryption: process.env.TEST_ENCRYPTION === 'true',
  testAnalytics: process.env.TEST_ANALYTICS !== 'false', // default true

  // Analytics wait time (ms)
  analyticsWaitMs: parseInt(process.env.ANALYTICS_WAIT_MS || '10000', 10),
};

/**
 * Validates required configuration is present.
 * @returns {{valid: boolean, errors: string[]}}
 */
export function validateConfig() {
  const errors = [];

  if (!config.apiToken) {
    errors.push('PIXFLARE_API_TOKEN environment variable is required');
  }

  // Username is optional - will be auto-detected

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Sets the username (used after auto-detection).
 */
export function setUsername(username) {
  config.username = username;
}

/**
 * Gets a timestamp-based test album name.
 * @returns {string}
 */
export function getTestAlbumName() {
  const timestamp = Date.now();
  return `${config.testAlbumPrefix}-${timestamp}`;
}

/**
 * Gets a timestamp-based test tag.
 * @returns {string}
 */
export function getTestTag() {
  const timestamp = Date.now();
  return `${config.testTag}-${timestamp}`;
}

export default config;
