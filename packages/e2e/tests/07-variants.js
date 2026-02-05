/**
 * Variant management API tests.
 * Tests variant listing, generation, deletion, and regeneration endpoints.
 */

import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Runs variant management tests.
 */
export async function run(testConfig) {
  logger.phase(7, 'Variant Management API');

  const images = context.getImages();

  if (images.length === 0) {
    logger.warn('No images to test');
    return;
  }

  const testImage = images[0];

  // Test 1: List variants
  logger.step(`Listing variants for image: ${testImage.id}`);
  try {
    const variants = await api.get(`/api/v1/images/${testImage.id}/variants`);

    logger.success(`Found ${variants.preset?.length || 0} preset variants`);
    logger.info(`Presets: ${variants.preset?.join(', ') || 'none'}`);

    if (variants.custom && variants.custom.length > 0) {
      logger.info(`Custom variants: ${variants.custom.length}`);
    }
  } catch (err) {
    logger.error(`Failed to list variants: ${err.message}`);
  }

  // Test 2: Request variant generation
  logger.step('Requesting variant generation');
  try {
    await api.post(`/api/v1/images/${testImage.id}/variants`, {
      variants: ['w1024', 'w2048'],
    });

    logger.success('Variant generation requested (202 Accepted)');
  } catch (err) {
    logger.error(`Failed to request variants: ${err.message}`);
  }

  // Test 3: Delete a specific variant (if any exist)
  logger.step('Testing variant deletion');
  try {
    const variants = await api.get(`/api/v1/images/${testImage.id}/variants`);

    if (variants.preset && variants.preset.length > 0) {
      const variantToDelete = variants.preset[0];

      await api.del(`/api/v1/images/${testImage.id}/variants/${variantToDelete}`);
      logger.success(`Deleted variant: ${variantToDelete}`);
    } else {
      logger.warn('No variants to delete');
    }
  } catch (err) {
    logger.error(`Failed to delete variant: ${err.message}`);
  }

  // Test 4: Regenerate variant
  logger.step('Testing variant regeneration');
  try {
    const result = await api.post(`/api/v1/images/${testImage.id}/variants/w512/regenerate`);

    logger.success(`Variant regeneration: ${result.status}`);
  } catch (err) {
    logger.error(`Failed to regenerate variant: ${err.message}`);
  }

  logger.success('Variant management tests complete');
}
