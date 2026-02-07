/**
 * AI classification tests (optional).
 * Tests AI analysis endpoints.
 */

import * as logger from '../lib/logger.js';
import config from '../lib/config.js';

/**
 * Runs AI classification tests.
 */
export async function run(testConfig) {
  logger.phase(11, 'AI Classification');

  if (!config.testAiClassification) {
    logger.warn('AI classification testing disabled (TEST_AI_CLASSIFICATION=false)');
    logger.info('  Enable with: TEST_AI_CLASSIFICATION=true');
    return { skipped: true };
  }

  logger.warn('AI classification testing not yet implemented');
  logger.info('Future implementation will test:');
  logger.info('  - Manual AI analysis trigger (POST /api/v1/images/:id/ai/analyze)');
  logger.info('  - Fetch AI results (GET /api/v1/images/:id/ai)');
  logger.info('  - Validate labels, categories, and NSFW detection');

  return { skipped: true, reason: 'not_implemented' };
}
