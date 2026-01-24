/**
 * Cache Invalidation Utilities
 */

import type { VariantPreset } from '@pixflare/shared/types';
import { buildCdnUrl } from '@pixflare/shared/urls';
import { parseJsonSafe } from '@pixflare/shared/utils';
import { createLogger } from './logger';

const logger = createLogger({ operation: 'cache' });

/**
 * Purge Cloudflare cache for specific URLs
 */
export async function purgeCacheUrls(
  zoneId: string | undefined,
  apiToken: string | undefined,
  urls: string[]
): Promise<boolean> {
  if (!zoneId || !apiToken || urls.length === 0) {
    logger.warn('Cache purge skipped - missing credentials or no URLs', { urlCount: urls.length });
    return false;
  }

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify({ files: urls }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      logger.error('Cache purge failed', new Error(error), { urls });
      return false;
    }

    logger.info('Cache purged successfully', { urlCount: urls.length });
    return true;
  } catch (error) {
    logger.error('Cache purge error', error, { urls });
    return false;
  }
}

/**
 * Build all CDN URLs for an image (original + all variants)
 */
export function buildImageCacheUrls(
  cdnHost: string,
  owner: string,
  albumSlug: string,
  filename: string,
  variantsReady: string
): string[] {
  const urls: string[] = [];

  // Original/default variant
  urls.push(buildCdnUrl(cdnHost, owner, albumSlug, filename));

  // All ready variants
  const variants = parseJsonSafe<VariantPreset[]>(variantsReady, []);
  for (const variant of variants) {
    urls.push(buildCdnUrl(cdnHost, owner, albumSlug, filename, variant));
  }

  return urls;
}

/**
 * Invalidate cache for a specific variant
 */
export async function invalidateVariantCache(
  zoneId: string | undefined,
  apiToken: string | undefined,
  cdnHost: string,
  owner: string,
  albumSlug: string,
  filename: string,
  variantKey: string
): Promise<void> {
  const urls: string[] = [];

  // Build URL for the specific variant
  // For preset variants: variantKey is like "w128", "w256", etc.
  // For custom variants: variantKey is like "w800-h600-q80-fitcover"
  urls.push(buildCdnUrl(cdnHost, owner, albumSlug, filename, variantKey as VariantPreset));

  await purgeCacheUrls(zoneId, apiToken, urls);
}

/**
 * Invalidate cache for a deleted image
 */
export async function invalidateImageCache(
  zoneId: string | undefined,
  apiToken: string | undefined,
  cdnHost: string,
  owner: string,
  albumSlug: string,
  filename: string,
  variantsReady: string,
  imageId: string
): Promise<void> {
  const urls = buildImageCacheUrls(cdnHost, owner, albumSlug, filename, variantsReady);

  // Also add short URL
  urls.push(`https://${cdnHost}/i/${imageId}`);
  urls.push(`https://${cdnHost}/${imageId}`);

  await purgeCacheUrls(zoneId, apiToken, urls);
}
