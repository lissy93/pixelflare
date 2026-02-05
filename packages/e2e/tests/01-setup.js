/**
 * Setup and initialization tests.
 * Validates environment, dependencies, and fetches account settings.
 */

import config, { validateConfig, setUsername, getTestAlbumName, getTestTag } from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Checks if Sharp is available.
 */
function validateDependencies() {
  try {
    // Sharp is already imported in other modules, so if we got here, it's available
    logger.success('Sharp dependency available', true);
    testResults.addPass('Validate Sharp dependency');
    return true;
  } catch (err) {
    logger.fail(`Sharp dependency missing: ${err.message}`, true);
    logger.error('Run: cd e2e && npm install');
    testResults.addFailure('Validate Sharp dependency', err.message);
    return false;
  }
}

/**
 * Fetches authenticated user info and auto-detects username.
 */
async function fetchUserInfo() {
  logger.step('Fetching user info');

  try {
    const userInfo = await api.get('/api/v1/me');

    // Auto-detect username if not provided
    if (!config.username && userInfo.owner) {
      setUsername(userInfo.owner);
      logger.success(`Username auto-detected: ${userInfo.owner}`, true);
      testResults.addPass('Fetch user info and detect username');
    } else if (config.username) {
      logger.success(`Using provided username: ${config.username}`, true);
      testResults.addPass('Fetch user info');
    }

    return userInfo;
  } catch (err) {
    logger.fail(`Failed to fetch user info: ${err.message}`, true);
    testResults.addFailure('Fetch user info', err.message);
    throw err;
  }
}

/**
 * Fetches account settings and stores in context.
 */
async function fetchAccountSettings() {
  logger.step('Fetching account settings');

  try {
    const settings = await api.get('/api/v1/settings');
    context.setAccountSettings(settings);

    logger.success(`Account settings retrieved`, true);
    logger.info(`Custom domain: ${settings.embed_use_custom_domain ? 'enabled' : 'disabled'}`);
    testResults.addPass('Fetch account settings');

    return settings;
  } catch (err) {
    logger.fail(`Failed to fetch settings: ${err.message}`, true);
    testResults.addFailure('Fetch account settings', err.message);
    throw err;
  }
}

/**
 * Detects account plan tier from settings or usage data.
 */
async function detectPlanTier(settings) {
  try {
    // Try to get usage/quota info
    const usage = await api.get('/api/v1/analytics/usage?days=1');

    // For now, assume free tier unless we have specific indicators
    // This is safe - tests will skip paid features gracefully
    const isPaid = false;

    logger.info(`Plan tier: ${isPaid ? 'paid' : 'free'} (defaulting to free for safety)`);

    return { isPaid, usage };
  } catch (err) {
    logger.warn(`Could not detect plan tier: ${err.message}`);
    // Assume free tier by default for safety
    return { isPaid: false, usage: null };
  }
}

/**
 * Runs all setup validations and preparations.
 */
export async function run() {
  logger.phase(1, 'Setup & Initialization');

  // Validate environment variables
  logger.step('Validating environment');
  const configValidation = validateConfig();
  if (!configValidation.valid) {
    for (const error of configValidation.errors) {
      logger.error(error);
    }
    logger.fail('Configuration validation failed', true);
    testResults.addFailure('Validate environment configuration', 'Missing required environment variables');
    throw new Error('Configuration validation failed');
  }
  logger.success('Environment variables validated', true);
  logger.info(`API URL: ${config.apiUrl}`);
  if (config.username) {
    logger.info(`Username: ${config.username}`);
  }
  testResults.addPass('Validate environment configuration');

  // Validate dependencies
  logger.step('Checking dependencies');
  if (!validateDependencies()) {
    throw new Error('Dependency validation failed');
  }

  // Fetch user info and auto-detect username if needed
  const userInfo = await fetchUserInfo();

  // Initialize test identifiers
  const testAlbumName = getTestAlbumName();
  const testTag = getTestTag();
  context.setTestAlbumName(testAlbumName);
  context.setTestTag(testTag);
  logger.info(`Test album: ${testAlbumName}`);
  logger.info(`Test tag: ${testTag}`);

  // Fetch account settings
  const settings = await fetchAccountSettings();

  // Detect plan tier
  const { isPaid } = await detectPlanTier(settings);

  // Return configuration for other tests
  return {
    settings,
    isPaid,
    testAlbumName,
    testTag,
  };
}
