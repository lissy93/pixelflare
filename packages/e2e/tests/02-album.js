/**
 * Album creation tests.
 * Creates test album for organizing uploaded images.
 */

import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Creates the test album.
 */
export async function run(testConfig) {
  logger.phase(2, 'Album Creation');

  const { testAlbumName } = testConfig;

  logger.step(`Creating test album: ${testAlbumName}`);

  try {
    const albumData = await api.post('/api/v1/albums', {
      album: testAlbumName,
      title: `E2E Test Album (${new Date().toISOString()})`,
      description: 'Automated E2E test album - safe to delete',
      permission: 'public',
    });

    context.addAlbum(albumData);

    logger.success(`Album created: ${albumData.album}`, true);
    logger.info(`ID: ${albumData.id || 'N/A'}`);
    logger.info(`Permission: ${albumData.permission}`);
    testResults.addPass('Create album');

    // Verify album was created by fetching it
    logger.step('Verifying album creation');
    const verifyAlbum = await api.get(`/api/v1/albums/${testAlbumName}`);

    if (verifyAlbum.album !== testAlbumName) {
      throw new Error(`Album verification failed: expected ${testAlbumName}, got ${verifyAlbum.album}`);
    }

    logger.success('Album verified successfully', true);
    testResults.addPass('Verify album creation');

    return albumData;
  } catch (err) {
    logger.fail(`Album creation failed: ${err.message}`, true);
    testResults.addFailure('Create/verify album', err.message);
    throw err;
  }
}
