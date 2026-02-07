/**
 * Encrypted image tests (optional).
 * Tests client-side encrypted uploads and token-based access.
 */

import * as logger from '../lib/logger.js';
import config from '../lib/config.js';

/**
 * Runs encryption tests.
 */
export async function run(testConfig) {
  logger.phase(10, 'Encrypted Images');

  if (!config.testEncryption) {
    logger.warn('Encryption testing disabled (TEST_ENCRYPTION=false)');
    logger.info('  Enable with: TEST_ENCRYPTION=true');
    return { skipped: true };
  }

  logger.warn('Encryption testing not yet implemented');
  logger.info('Future implementation will test:');
  logger.info('  - Encrypted image upload (is_encrypted=1)');
  logger.info('  - Token generation (POST /api/v1/images/:id/token)');
  logger.info('  - Token-based access (GET /i/:id?t=TOKEN)');
  logger.info('  - Format conversion blocking for encrypted images');

  return { skipped: true, reason: 'not_implemented' };
}
