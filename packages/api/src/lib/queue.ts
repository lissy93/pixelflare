/**
 * PixelFlare CDN - Queue Helpers
 *
 * Functions for enqueuing variant generation jobs.
 */

import type { Queue } from '@cloudflare/workers-types';
import type { VariantQueueMessage } from '@pixflare/shared/types';
import type { VariantPreset } from '@pixflare/config';

/**
 * Enqueue a variant generation job
 */
export async function enqueueVariantGeneration(
  queue: Queue,
  imageId: string,
  owner: string,
  albumSlug: string,
  filename: string,
  variant: VariantPreset
): Promise<void> {
  const message: VariantQueueMessage = {
    image_id: imageId,
    owner,
    album_slug: albumSlug,
    filename,
    variant,
  };

  await queue.send(message);
}

/**
 * Enqueue multiple variant generation jobs
 */
export async function enqueueVariantGenerationBatch(
  queue: Queue,
  imageId: string,
  owner: string,
  albumSlug: string,
  filename: string,
  variants: VariantPreset[]
): Promise<void> {
  const messages = variants.map((variant) => ({
    body: {
      image_id: imageId,
      owner,
      album_slug: albumSlug,
      filename,
      variant,
    } as VariantQueueMessage,
  }));

  await queue.sendBatch(messages);
}
