/**
 * Scheduled Image Expiration
 * Soft-deletes images that have reached their expiration date
 */

import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { softDeleteExpiredImages } from '@/services/images/expiration';

export async function handleScheduledImageExpiration(env: Env): Promise<{ expiredCount: number }> {
  const db = getDb(env.DB);
  const expiredCount = await softDeleteExpiredImages(
    db,
    env.CDN_PUBLIC_HOST,
    env.CLOUDFLARE_ZONE_ID,
    env.CLOUDFLARE_API_TOKEN
  );

  return { expiredCount };
}
