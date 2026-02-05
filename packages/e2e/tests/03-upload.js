/**
 * Image upload tests.
 * Generates and uploads test images with various options.
 */

import config from '../lib/config.js';
import * as logger from '../lib/logger.js';
import * as api from '../lib/api-client.js';
import context from '../lib/test-context.js';
import testResults from '../lib/test-results.js';
import { generateTestImages, getMimeType } from '../lib/image-generator.js';

/**
 * Upload configurations with varying options to test different features.
 */
const uploadConfigs = [
  { quality: 90, strip_metadata: true, generate_variants: ['w256', 'w512'], visibility: 'public' },
  { quality: 75, strip_metadata: false, generate_variants: ['thumb', 'og-image'], visibility: 'public' },
  { quality: 100, strip_metadata: true, generate_variants: ['w1024'], visibility: 'private' },
  { quality: 50, strip_metadata: false, generate_variants: [], visibility: 'public' },
  { quality: 85, strip_metadata: true, generate_variants: ['w128', 'w256', 'w512'], visibility: 'public' },
  { quality: 80, strip_metadata: false, generate_variants: ['thumb'], visibility: 'public' },
  { quality: 95, strip_metadata: true, generate_variants: ['w1536', 'w2048'], visibility: 'public' },
  { quality: 70, strip_metadata: false, generate_variants: ['og-image', 'w512'], visibility: 'public' },
  { quality: 90, strip_metadata: true, generate_variants: ['w256'], visibility: 'public' },
  { quality: 85, strip_metadata: false, generate_variants: ['thumb', 'w512', 'w1024'], visibility: 'public' },
];

/**
 * Uploads a single image.
 */
async function uploadImage(imageData, uploadConfig, testAlbumName, testTag, index, total) {
  const { buffer, format, width, height, filename } = imageData;

  logger.progress(index + 1, total, `Uploading ${filename}`);

  // Step 1: Create image metadata and get upload URL
  const createPayload = {
    filename,
    content_type: getMimeType(format),
    size_bytes: buffer.length,
    album: testAlbumName,
    tags: [testTag, `format-${format}`, `size-${width}x${height}`],
    alt: `E2E test image ${index + 1}`,
    ...uploadConfig,
  };

  const imageResource = await api.post('/api/v1/images', createPayload);

  logger.info(`Created metadata (ID: ${imageResource.id})`);

  // Step 2: Upload actual file to signed URL
  // The API returns an 'upload' object with upload_url and expires_at
  const uploadUrl = imageResource.upload?.upload_url;

  if (!uploadUrl) {
    throw new Error(`No upload URL in response. Response: ${JSON.stringify(imageResource, null, 2)}`);
  }

  await api.put(uploadUrl, buffer, {
    headers: {
      'Content-Type': getMimeType(format),
    },
  });

  logger.info(`Uploaded file to R2`);

  // Step 3: Mark upload as complete
  await api.post(`/api/v1/images/${imageResource.id}/complete`);

  logger.success(`Upload complete: ${filename}`, true);
  testResults.addPass(`Upload image ${filename}`);

  // Store in context with original dimensions for later validation
  context.addImage({
    ...imageResource,
    width,
    height,
    originalWidth: width,
    originalHeight: height,
    originalFormat: format,
    originalFilename: filename,
  });

  return imageResource;
}

/**
 * Runs all image upload tests.
 */
export async function run(testConfig) {
  logger.phase(3, 'Image Upload');

  const { testAlbumName, testTag } = testConfig;

  // Generate test images
  logger.step('Generating test images');
  const images = await generateTestImages(config.testImageCount);
  logger.success(`Generated ${images.length} test images`);

  // Upload each image with different configurations
  logger.step('Uploading images to API');

  const uploadedImages = [];

  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    const config = uploadConfigs[i % uploadConfigs.length];

    try {
      const uploaded = await uploadImage(image, config, testAlbumName, testTag, i, images.length);
      uploadedImages.push(uploaded);
    } catch (err) {
      // If quota exceeded (402), stop trying to upload more
      if (err.status === 402) {
        logger.warn(`Quota exceeded after ${uploadedImages.length} images`, true);
        logger.warn(`Continuing with ${uploadedImages.length} uploaded images`, true);
        testResults.addSkip(`Upload image ${image.filename}`, 'Quota exceeded');
        break;
      }

      logger.fail(`Failed to upload ${image.filename}: ${err.message}`, true);
      testResults.addFailure(`Upload image ${image.filename}`, err.message);
      throw err;
    }
  }

  if (uploadedImages.length === 0) {
    throw new Error('No images were uploaded successfully');
  }

  logger.success(`Successfully uploaded ${uploadedImages.length}/${images.length} images`);

  // Verify images via API
  logger.step('Verifying uploaded images');
  const imagesList = await api.get(`/api/v1/images?album=${testAlbumName}&limit=100`);

  if (imagesList.data.length < uploadedImages.length) {
    logger.warn(`Expected ${uploadedImages.length} images, found ${imagesList.data.length}`, true);
    testResults.addFailure('Verify all uploaded images in API', `Expected ${uploadedImages.length}, found ${imagesList.data.length}`);
  } else {
    logger.success(`Verified all ${uploadedImages.length} images in API`, true);
    testResults.addPass('Verify all uploaded images in API');
  }

  return { uploadedImages, generatedImages: images };
}
