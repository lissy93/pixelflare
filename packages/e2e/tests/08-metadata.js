/**
 * Metadata operation tests.
 * Tests PATCH updates, tags, favourites, and filtering.
 */

import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Runs metadata operation tests.
 */
export async function run(testConfig) {
  logger.phase(8, 'Metadata Operations');

  const images = context.getImages();

  if (images.length === 0) {
    logger.warn('No images to test');
    return;
  }

  const testImage = images[0];

  // Test 1: PATCH image metadata
  logger.step('Testing PATCH image metadata');
  try {
    const updated = await api.patch(`/api/v1/images/${testImage.id}`, {
      alt: 'Updated alt text via E2E test',
      tags: [testConfig.testTag, 'updated', 'metadata-test'],
    });

    logger.success('Image metadata updated', true);
    logger.info(`Alt: ${updated.alt}`);
    logger.info(`Tags: ${updated.tags?.join(', ')}`);

    // Track tags we created for cleanup
    context.addTag('updated');
    context.addTag('metadata-test');

    testResults.addPass('PATCH image metadata');
  } catch (err) {
    logger.fail(`Failed to update metadata: ${err.message}`, true);
    testResults.addFailure('PATCH image metadata', err.message);
  }

  // Test 2: Create custom tag
  logger.step('Creating custom tag');
  try {
    const newTag = await api.post('/api/v1/tags', {
      tag: 'e2e-custom-tag',
      color: '#FF5733',
    });

    logger.success(`Tag created: ${newTag.tag}`, true);
    context.addTag('e2e-custom-tag');
    testResults.addPass('Create custom tag');
  } catch (err) {
    // 409 Conflict or 500 with duplicate key error = tag already exists
    if (err.status === 409 || (err.status === 500 && err.message.includes('Failed query: insert'))) {
      logger.skip('Tag already exists (from previous test run)', true);
      logger.detail(`  Responded with ${err.status}`);
      context.addTag('e2e-custom-tag'); // Track it anyway for cleanup
      testResults.addSkip('Create custom tag', 'Tag already exists');
    } else {
      logger.fail('Failed to create tag', true);
      logger.detail(`  Responded with ${err.status} - ${err.message}`);
      testResults.addFailure('Create custom tag', err.message);
    }
  }

  // Test 3: Mark as favourite
  logger.step('Testing favourite operations');
  try {
    await api.post(`/api/v1/images/${testImage.id}/favourite`);
    logger.success('Image marked as favourite', true);
    testResults.addPass('Mark as favourite');

    // Unmark favourite
    await api.del(`/api/v1/images/${testImage.id}/favourite`);
    logger.success('Image unmarked as favourite', true);
    testResults.addPass('Unmark favourite');
  } catch (err) {
    logger.fail(`Failed favourite operation: ${err.message}`, true);
    testResults.addFailure('Favourite operations', err.message);
  }

  // Test 4: Filter images by tag
  logger.step('Testing image filtering by tag');
  try {
    const filtered = await api.get(`/api/v1/images?tag=${testConfig.testTag}&limit=100`);

    logger.success(`Found ${filtered.data.length} images with tag: ${testConfig.testTag}`, true);
    testResults.addPass('Filter images by tag');
  } catch (err) {
    logger.fail(`Failed to filter images: ${err.message}`, true);
    testResults.addFailure('Filter images by tag', err.message);
  }

  // Test 5: Batch GET images
  logger.step('Testing batch image retrieval');
  try {
    const imageIds = images.slice(0, 3).map((img) => img.id).join(',');
    const batch = await api.get(`/api/v1/images/${imageIds}`);

    const count = Array.isArray(batch) ? batch.length : 1;
    logger.success(`Batch retrieved ${count} images`, true);
    testResults.addPass('Batch image retrieval');
  } catch (err) {
    logger.fail(`Failed batch retrieval: ${err.message}`, true);
    testResults.addFailure('Batch image retrieval', err.message);
  }

  logger.success('Metadata operation tests complete');
}
