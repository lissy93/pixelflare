/**
 * Public endpoint tests (no authentication required).
 * Tests health checks and public-facing endpoints.
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Tests authentication rejection (401).
 */
async function testAuthRejection() {
  logger.step('Testing authentication rejection');

  try {
    await api.getPublic('/api/v1/images');
    logger.fail('Expected 401 but request succeeded', true);
    testResults.addFailure('Auth rejection test', 'Should have returned 401');
  } catch (err) {
    if (err.status === 401) {
      logger.success('401 Unauthorized returned correctly', true);
      testResults.addPass('Auth rejection (401)');
    } else {
      logger.fail(`Expected 401, got ${err.status}: ${err.message}`, true);
      testResults.addFailure('Auth rejection test', `Got ${err.status} instead of 401`);
    }
  }
}

/**
 * Tests a public endpoint with optional skip on 404/403.
 */
async function testPublicEndpoint(path, testName, skipOnNotFound = false) {
  try {
    const data = await api.getPublic(path);
    logger.success(`${testName} retrieved`, true);
    testResults.addPass(testName);
    return data;
  } catch (err) {
    if (skipOnNotFound && (err.status === 404 || err.status === 403)) {
      logger.skip(`${testName} not available`, true);
      testResults.addSkip(testName, 'Not public or not found');
    } else {
      logger.fail(`${testName} failed: ${err.message}`, true);
      testResults.addFailure(testName, err.message);
    }
  }
}

/**
 * Tests health check endpoints.
 */
async function testHealthChecks() {
  logger.step('Testing health check endpoints');

  const status = await testPublicEndpoint('/api/v1/status', 'GET /status');
  if (status?.status === 'ok' || status?.healthy === true) {
    logger.info('Service is healthy');
  }
}

/**
 * Tests authenticated status endpoint.
 */
async function testDetailedStatus() {
  logger.step('Testing detailed status endpoint');

  try {
    const detailed = await api.get('/api/v1/status/detailed');
    logger.success('Detailed status retrieved', true);
    testResults.addPass('GET /status/detailed (authenticated)');
    if (detailed?.version) {
      logger.info(`Version: ${detailed.version}`);
    }
  } catch (err) {
    logger.fail(`Detailed status failed: ${err.message}`, true);
    testResults.addFailure('GET /status/detailed', err.message);
  }
}

/**
 * Tests public user endpoints.
 */
async function testPublicUserEndpoints() {
  if (!config.username) {
    logger.skip('Username not set, skipping public user tests', true);
    testResults.addSkip('Public user endpoints', 'Username not set');
    return;
  }

  logger.step('Testing public user endpoints');

  const profile = await testPublicEndpoint(
    `/api/v1/public/users/${config.username}`,
    'GET /public/users/:owner',
    true
  );
  if (profile?.owner) {
    logger.info(`Owner: ${profile.owner}`);
  }

  const albums = await testPublicEndpoint(
    `/api/v1/public/users/${config.username}/albums`,
    'GET /public/users/:owner/albums',
    true
  );
  const albumCount = albums?.data?.length || albums?.length || 0;
  logger.info(`Public albums: ${albumCount}`);

  const images = await testPublicEndpoint(
    `/api/v1/public/users/${config.username}/images`,
    'GET /public/users/:owner/images',
    true
  );
  const imageCount = images?.data?.length || images?.length || 0;
  logger.info(`Public images: ${imageCount}`);
}

/**
 * Runs public endpoint tests.
 */
export async function run(testConfig) {
  logger.phase(0, 'Public Endpoints & Status');

  await testAuthRejection();
  await testHealthChecks();
  await testDetailedStatus();
  await testPublicUserEndpoints();

  logger.success('Public endpoint tests complete');
}
