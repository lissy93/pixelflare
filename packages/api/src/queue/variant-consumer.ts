/**
 * Pixelflare CDN - Variant Queue Consumer
 *
 * Processes variant generation jobs from the queue.
 */

import { images } from '@database';
import { eq } from 'drizzle-orm';
import type { VariantPreset } from '@pixflare/config';
import { isFormatSupportedForAI } from '@pixflare/config';
import type { Env, VariantQueueMessage } from '@pixflare/shared/types';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';
import { parseJsonSafe, now } from '@pixflare/shared/utils';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';
import {
  isAIEnabled,
  analyzeImage,
  storeAnalysisResults,
  isImageAnalyzed,
} from '@/services/ai-classification';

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

  // Process AI classification for the first image in the batch (once per image)
  // We only need to analyze the original image once, not for every variant
  if (batch.messages.length > 0 && isAIEnabled(env)) {
    const firstMessage = batch.messages[0].body;
    const { image_id, owner, album_slug, filename } = firstMessage;

    try {
      // Check if already analyzed to avoid duplicate processing
      const alreadyAnalyzed = await isImageAnalyzed(db, owner, image_id);
      if (!alreadyAnalyzed) {
        await processAIClassification(image_id, owner, album_slug, filename, env, db);
      }
    } catch (error) {
      // Log error but don't fail the entire batch
      logger.error('Error processing AI classification', error, { imageId: image_id });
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

  logger.info('Processing variant DB update', { variant, imageId: image_id });

  // Check if variant already exists and verify ownership
  const imageResult = await db.select().from(images).where(eq(images.id, image_id)).limit(1);

  if (imageResult.length === 0) {
    logger.warn('Image not found, skipping variant DB update', { imageId: image_id });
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
  const variantsReady = parseJsonSafe<VariantPreset[] | string[]>(image.variants_ready, []);

  // Check if variant already marked as ready
  if (variantsReady.includes(variant)) {
    logger.info('Variant already marked as ready in DB', { variant, imageId: image_id });
    return;
  }

  // Verify the variant exists in R2 (should have been cached immediately by core-serving)
  const variantKey = buildR2VariantKey(owner, album_slug, filename, variant);
  const variantExists = await env.R2_BUCKET.head(variantKey);

  if (!variantExists) {
    logger.warn('Variant not found in R2, but updating DB anyway', {
      variant,
      imageId: image_id,
      variantKey,
    });
    // Note: This is an edge case. The variant should have been cached immediately
    // by core-serving.ts when it was first requested. We still update the DB
    // to prevent repeated queue processing.
  } else {
    logger.info('Verified variant exists in R2', {
      variant,
      imageId: image_id,
      size: variantExists.size,
    });
  }

  // Update variants_ready in database
  const updatedVariants = [...variantsReady, variant];
  await db
    .update(images)
    .set({
      variants_ready: JSON.stringify(updatedVariants),
      updated_at: now(),
    })
    .where(eq(images.id, image_id));

  logger.info('Successfully updated variants_ready in DB', { variant, imageId: image_id });
}

/**
 * Process AI classification for an image
 */
async function processAIClassification(
  imageId: string,
  owner: string,
  albumSlug: string,
  filename: string,
  env: Env,
  db: ReturnType<typeof getDb>
): Promise<void> {
  logger.info('Starting AI classification', { imageId });

  // Get image metadata from database
  const imageResult = await db.select().from(images).where(eq(images.id, imageId)).limit(1);

  if (imageResult.length === 0) {
    logger.warn('Image not found for AI classification', { imageId });
    return;
  }

  const image = imageResult[0];

  // Check if image format is supported for AI analysis (skip GIF, SVG, HEIC, HEIF)
  if (!isFormatSupportedForAI(image.content_type)) {
    logger.info('Skipping AI classification for unsupported format', {
      imageId,
      contentType: image.content_type,
    });
    return;
  }

  // Get original image from R2
  const originalKey = buildR2Key(owner, albumSlug, filename);
  const originalObject = await env.R2_BUCKET.get(originalKey);

  if (!originalObject) {
    logger.error('Original image not found for AI classification', undefined, { originalKey });
    return;
  }

  const imageData = await originalObject.arrayBuffer();

  // Run AI analysis
  const analysisResult = await analyzeImage(env, imageData, {
    imageId,
    owner,
    width: image.width || undefined,
    height: image.height || undefined,
  });

  // Store results
  await storeAnalysisResults(db, env, imageId, owner, analysisResult);

  logger.info('AI classification completed', {
    imageId,
    labels: analysisResult.labels.length,
    processingTime: analysisResult.processingTimeMs,
  });
}
