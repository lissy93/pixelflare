/**
 * PixelFlare CDN - Variant Queue Consumer
 *
 * Processes variant generation jobs from the queue.
 */

import { eq } from 'drizzle-orm';
import type { VariantPreset } from '@pixflare/config';
import { VARIANT_CONFIG } from '@pixflare/config';
import type { Env, VariantQueueMessage } from '@pixflare/shared/types';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';
import { parseJsonSafe, now } from '@pixflare/shared/utils';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';
import { images } from '@database';

/**
 * Queue message handler for variant generation
 */
export async function handleVariantQueue(
  batch: MessageBatch<VariantQueueMessage>,
  env: Env
): Promise<void> {
  const db = getDb(env.DB);

  for (const message of batch.messages) {
    try {
      await processVariantGeneration(message.body, env, db);
      message.ack();
    } catch (error) {
      logger.error('Error processing variant generation', error, { messageId: message.id });
      message.retry();
    }
  }
}

/**
 * Process a single variant generation job
 */
async function processVariantGeneration(
  message: VariantQueueMessage,
  env: Env,
  db: ReturnType<typeof getDb>
): Promise<void> {
  const { image_id, owner, album_slug, filename, variant } = message;

  logger.info('Generating variant', { variant, imageId: image_id });

  // Check if variant already exists and verify ownership
  const imageResult = await db.select().from(images).where(eq(images.id, image_id)).limit(1);

  if (imageResult.length === 0) {
    logger.warn('Image not found, skipping variant generation', { imageId: image_id });
    return;
  }

  const image = imageResult[0];

  // Security: Verify that the owner in the message matches the image owner
  if (image.owner !== owner) {
    logger.error('Owner mismatch for image', undefined, {
      imageId: image_id,
      expectedOwner: image.owner,
      receivedOwner: owner,
    });
    return;
  }
  const variantsReady = parseJsonSafe<VariantPreset[]>(image.variants_ready, []);

  // Check if variant already generated
  if (variantsReady.includes(variant)) {
    logger.info('Variant already exists', { variant, imageId: image_id });
    return;
  }

  // Get original image from R2
  const originalKey = buildR2Key(owner, album_slug, filename);
  const originalObject = await env.R2_BUCKET.get(originalKey);

  if (!originalObject) {
    logger.error('Original image not found', undefined, { originalKey });
    return;
  }

  // Get variant configuration
  // eslint-disable-next-line security/detect-object-injection
  const config = VARIANT_CONFIG[variant];
  const originalData = await originalObject.arrayBuffer();

  // Transform the image
  const transformedData = transformImage(originalData, variant, config);

  // Store variant in R2
  const variantKey = buildR2VariantKey(owner, album_slug, filename, variant);
  await env.R2_BUCKET.put(variantKey, transformedData, {
    httpMetadata: {
      contentType: image.content_type || 'image/jpeg',
    },
    customMetadata: {
      variant,
      imageId: image_id,
      originalKey,
    },
  });

  // Update variants_ready in database
  const updatedVariants = [...variantsReady, variant];
  await db
    .update(images)
    .set({
      variants_ready: JSON.stringify(updatedVariants),
      updated_at: now(),
    })
    .where(eq(images.id, image_id));

  logger.info('Successfully generated variant', { variant, imageId: image_id });
}

/**
 * Transform image data
 * Placeholder - in production use actual image transformation
 */
function transformImage(
  data: ArrayBuffer,
  _variant: VariantPreset,
  _config: (typeof VARIANT_CONFIG)[VariantPreset]
): ArrayBuffer {
  // TODO: Implement actual image transformation using:
  // - Cloudflare Images API
  // - Workers Image API (cf.image in fetch)
  // - Or a WebAssembly image processing library

  // For now, return the original data
  return data;
}
