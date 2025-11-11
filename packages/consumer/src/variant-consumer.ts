/**
 * PixelFlare CDN - Variant Consumer Worker
 *
 * Queue consumer that processes variant generation jobs.
 * Listens to VARIANT_QUEUE and generates image variants.
 */

import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { VariantPreset } from '@pixflare/config';
import { VARIANT_CONFIG } from '@pixflare/config';
import type { Env, VariantQueueMessage } from '@pixflare/shared/types';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';
import { parseJsonSafe, now } from '@pixflare/shared/utils';
import { images } from '../../database/schema';

export default {
  /**
   * Queue message handler
   */
  async queue(batch: MessageBatch<VariantQueueMessage>, env: Env): Promise<void> {
    const db = drizzle(env.DB);

    for (const message of batch.messages) {
      try {
        await processVariantGeneration(message.body, env, db);
        message.ack();
      } catch (error) {
        console.error('Error processing variant generation:', error);
        message.retry();
      }
    }
  },
};

/**
 * Process a single variant generation job
 */
async function processVariantGeneration(
  message: VariantQueueMessage,
  env: Env,
  db: ReturnType<typeof drizzle>
): Promise<void> {
  const { image_id, owner, album_slug, filename, variant } = message;

  console.warn(`Generating variant ${variant} for image ${image_id}`);

  // Check if variant already exists
  const imageResult = await db.select().from(images).where(eq(images.id, image_id)).limit(1);

  if (imageResult.length === 0) {
    console.warn(`Image ${image_id} not found, skipping variant generation`);
    return;
  }

  const image = imageResult[0];
  const variantsReady = parseJsonSafe<VariantPreset[]>(image.variants_ready, []);

  // Check if variant already generated
  if (variantsReady.includes(variant)) {
    console.warn(`Variant ${variant} already exists for image ${image_id}`);
    return;
  }

  // Get original image from R2
  const originalKey = buildR2Key(owner, album_slug, filename);
  const originalObject = await env.R2_BUCKET.get(originalKey);

  if (!originalObject) {
    console.error(`Original image not found at ${originalKey}`);
    return;
  }

  // Get variant configuration
  // eslint-disable-next-line security/detect-object-injection -- Safe: variant is validated VariantPreset from queue message
  const config = VARIANT_CONFIG[variant];
  const originalData = await originalObject.arrayBuffer();

  // Transform the image
  // Note: For production, you'd use Cloudflare Images API or a proper image transformation library
  // For now, we'll store the original as a placeholder variant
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

  console.warn(`Successfully generated variant ${variant} for image ${image_id}`);
}

/**
 * Transform image data
 * This is a placeholder - in production you'd use actual image transformation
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
  // In production, you would:
  // 1. Decode the image
  // 2. Resize/crop according to config.width, config.height, config.fit
  // 3. Re-encode the image
  // 4. Return the transformed data

  return data;
}
