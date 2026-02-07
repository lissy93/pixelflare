/**
 * Cleanup operations.
 * Deletes all test resources and verifies cleanup.
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';

/**
 * Soft deletes all test images.
 */
async function softDeleteImages() {
  const images = context.getImages();

  logger.step(`Soft deleting ${images.length} images`);

  let successCount = 0;
  let failureCount = 0;

  for (const image of images) {
    try {
      await api.del(`/api/v1/images/${image.id}`);
      logger.success(`Soft deleted: ${image.filename} (${image.id})`, true);
      testResults.addPass(`Soft delete image ${image.id}`);
      successCount++;
    } catch (err) {
      logger.fail(`Failed to delete ${image.id}: ${err.message}`, true);
      testResults.addFailure(`Soft delete image ${image.id}`, err.message);
      failureCount++;
    }
  }

  logger.summaryRow('Images soft deleted', `${successCount}/${images.length}`);

  return { successCount, failureCount };
}

/**
 * Verifies images return 410 Gone on CDN.
 */
async function verifySoftDelete() {
  const images = context.getImages();

  if (images.length === 0) {
    return;
  }

  logger.step('Verifying soft delete (expecting 410 Gone)');

  const testImage = images[0];
  const url = `${config.apiUrl}/${config.username}/${testImage.album}/${testImage.filename}`;

  try {
    await api.fetchImage(url);
    logger.fail('Image still accessible (expected 410 Gone)', true);
    testResults.addFailure('Verify soft delete', 'Image still accessible');
  } catch (err) {
    if (err.status === 410) {
      logger.success('Soft delete verified (410 Gone)', true);
      testResults.addPass('Verify soft delete (410 Gone)');
    } else if (err.status === 404) {
      logger.success('Image not found (404)', true);
      testResults.addPass('Verify soft delete (404 Not Found)');
    } else {
      logger.warn(`Unexpected status: ${err.status}`, true);
      testResults.addFailure('Verify soft delete', `Unexpected status: ${err.status}`);
    }
  }
}

/**
 * Restores one image and verifies accessibility.
 */
async function testRestore() {
  const images = context.getImages();

  if (images.length === 0) {
    return;
  }

  logger.step('Testing restore functionality');

  const testImage = images[0];

  try {
    await api.post(`/api/v1/images/${testImage.id}/restore`);
    logger.success(`Restored image: ${testImage.id}`, true);
    testResults.addPass('Restore soft-deleted image');

    // Verify accessible on CDN
    const url = `${config.apiUrl}/${config.username}/${testImage.album}/${testImage.filename}`;
    await api.fetchImage(url);
    logger.success('Image accessible after restore', true);
    testResults.addPass('Verify restored image accessible');

    // Delete again for cleanup
    await api.del(`/api/v1/images/${testImage.id}`);
    logger.info('Re-deleted for cleanup');
  } catch (err) {
    logger.fail(`Restore test failed: ${err.message}`, true);
    testResults.addFailure('Restore soft-deleted image', err.message);
  }
}

/**
 * Permanently deletes all images.
 */
async function permanentDeleteImages() {
  const images = context.getImages();

  logger.step(`Permanently deleting ${images.length} images`);

  let successCount = 0;
  let failureCount = 0;

  for (const image of images) {
    try {
      await api.del(`/api/v1/images/${image.id}/permanent`);
      context.removeImage(image.id);
      logger.success(`Permanently deleted: ${image.id}`, true);
      testResults.addPass(`Permanently delete image ${image.id}`);
      successCount++;
    } catch (err) {
      logger.fail(`Failed to permanently delete ${image.id}: ${err.message}`, true);
      testResults.addFailure(`Permanently delete image ${image.id}`, err.message);
      failureCount++;
    }
  }

  logger.summaryRow('Images permanently deleted', `${successCount}/${images.length}`);

  return { successCount, failureCount };
}

/**
 * Deletes the test album.
 */
async function deleteAlbum() {
  const albums = context.getAlbums();

  if (albums.length === 0) {
    return;
  }

  logger.step('Deleting test album');

  for (const album of albums) {
    try {
      await api.del(`/api/v1/albums/${album.album}`);
      context.removeAlbum(album.album);
      logger.success(`Deleted album: ${album.album}`, true);
      testResults.addPass(`Delete album ${album.album}`);
    } catch (err) {
      logger.fail(`Failed to delete album ${album.album}: ${err.message}`, true);
      testResults.addFailure(`Delete album ${album.album}`, err.message);
    }
  }
}

/**
 * Deletes custom tags created during tests.
 */
async function deleteTags() {
  logger.step('Deleting test tags');

  try {
    // Get all tags - handle different response structures
    const response = await api.get('/api/v1/tags');
    const allTags = Array.isArray(response)
      ? response
      : (response.data || response.tags || []);

    // Filter tags that match our test pattern or are in context
    const contextTags = context.getTags();
    const testTags = allTags.filter(t =>
      t.tag && (
        t.tag.startsWith('e2e-test-') ||
        t.tag === 'e2e-custom-tag' ||
        t.tag === 'updated' ||
        t.tag === 'metadata-test' ||
        t.tag.startsWith('format-') ||
        t.tag.startsWith('size-') ||
        contextTags.includes(t.tag)
      )
    );

    if (testTags.length === 0) {
      logger.info('  No test tags to delete');
      return;
    }

    let successCount = 0;
    let failureCount = 0;

    for (const tagObj of testTags) {
      try {
        await api.del(`/api/v1/tags/${tagObj.tag}`);
        context.removeTag(tagObj.tag);
        logger.success(`Deleted tag: ${tagObj.tag}`, true);
        testResults.addPass(`Delete tag ${tagObj.tag}`);
        successCount++;
      } catch (err) {
        logger.warn(`Could not delete tag ${tagObj.tag}: ${err.message}`, true);
        testResults.addFailure(`Delete tag ${tagObj.tag}`, err.message);
        context.removeTag(tagObj.tag); // Remove from context anyway
        failureCount++;
      }
    }

    if (successCount > 0) {
      logger.info(`Successfully deleted ${successCount}/${testTags.length} tags`);
    }
  } catch (err) {
    logger.warn(`Failed to delete tags: ${err.message}`, true);
    testResults.addFailure('Delete test tags', err.message);
  }
}

/**
 * Verifies all resources are cleaned up.
 */
function verifyCleanup() {
  logger.step('Verifying cleanup');

  const summary = context.getSummary();

  logger.info(`Remaining images: ${summary.images}`);
  logger.info(`Remaining albums: ${summary.albums}`);
  logger.info(`Remaining tags: ${summary.tags}`);

  if (context.isEmpty()) {
    logger.success('All test resources cleaned up successfully');
    return true;
  } else {
    logger.error('Some resources remain in context');
    logger.warn('Manual cleanup may be required for:');

    if (summary.images > 0) {
      const images = context.getImages();
      images.forEach((img) => logger.warn(`  - Image: ${img.id}`));
    }

    if (summary.albums > 0) {
      const albums = context.getAlbums();
      albums.forEach((album) => logger.warn(`  - Album: ${album.album}`));
    }

    return false;
  }
}

/**
 * Runs all cleanup operations.
 */
export async function run(testConfig) {
  logger.phase(12, 'Cleanup & Verification');

  try {
    // Soft delete all images
    await softDeleteImages();

    // Verify soft delete works
    await verifySoftDelete();

    // Test restore functionality
    await testRestore();

    // Permanently delete all images
    await permanentDeleteImages();

    // Delete album
    await deleteAlbum();

    // Delete tags
    await deleteTags();

    // Final verification
    const cleanupSuccess = verifyCleanup();

    return { cleanupSuccess };
  } catch (err) {
    logger.error(`Cleanup failed: ${err.message}`);
    logger.warn('Some test resources may remain');

    // Still try to verify what's left
    verifyCleanup();

    throw err;
  }
}
