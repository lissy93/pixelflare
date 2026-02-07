/**
 * Variant Queue Recovery
 * Processes variant generation jobs that failed to enqueue and were stored in KV fallback
 */

import type { Env } from '@pixflare/shared/types';
import { createLogger } from '@/lib/logger';
import { enqueueVariantGeneration } from '@/lib/queue';

export async function handleVariantQueueRecovery(env: Env): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  if (!env.KV_CACHE || !env.VARIANT_QUEUE) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  const logger = createLogger({ job: 'queue-recovery', type: 'scheduled' });
  const prefix = 'variant:pending:';
  const { keys } = await env.KV_CACHE.list({ prefix, limit: 1000 });

  let succeeded = 0;
  let failed = 0;

  for (const key of keys) {
    let job: any;
    try {
      const jobData = await env.KV_CACHE.get(key.name);
      if (!jobData) continue;

      job = JSON.parse(jobData);

      await enqueueVariantGeneration(
        env.VARIANT_QUEUE,
        job.image_id,
        job.owner,
        job.album_slug,
        job.filename,
        job.variant
      );

      await env.KV_CACHE.delete(key.name);
      succeeded++;
    } catch (error) {
      failed++;
      logger.error('Failed to recover variant job from KV fallback', error, {
        key: key.name,
        imageId: job?.image_id,
        variant: job?.variant,
      });
    }
  }

  return {
    processed: keys.length,
    succeeded,
    failed,
  };
}
