/**
 * Pixelflare CDN - Image Service Utilities
 *
 * Helper functions for image operations
 */

import { MAX_IMAGE_TITLE_TRUNCATION } from '@pixflare/config';
import type { Image, ImageResource, VariantPreset } from '@pixflare/shared/types';
import { buildCdnUrl, buildR2Key } from '@pixflare/shared/urls';
import { parseJsonSafe } from '@pixflare/shared/utils';

/**
 * Build FTS5 MATCH query with prefix matching
 * Note: FTS5 only supports suffix wildcards (term*), not substring matching
 */
export function buildFtsQuery(searchQuery: string): string {
  // Sanitize query - remove potentially problematic characters
  const sanitized = searchQuery
    .replace(/[^a-zA-Z0-9\s-_]/g, ' ')
    .trim()
    .slice(0, MAX_IMAGE_TITLE_TRUNCATION);

  if (!sanitized) return '';

  // Tokenize query - split on whitespace AND special chars (hyphens, underscores)
  // to match how FTS5 tokenizes (it treats these as word separators)
  const terms = sanitized.split(/[\s\-_]+/).filter((t) => t.length > 0);
  if (terms.length === 0) return '';

  // Build FTS5 query with field boosting and prefix matching
  const termQueries = terms.map((term) => {
    const parts = [];
    const lowerTerm = term.toLowerCase();

    // Image ID gets very high priority (boost ~5x) for exact matching
    parts.push(`image_id:${lowerTerm}*`);
    parts.push(`image_id:${lowerTerm}*`);
    parts.push(`image_id:${lowerTerm}*`);
    parts.push(`image_id:${lowerTerm}*`);
    parts.push(`image_id:${lowerTerm}*`);

    // Filename gets highest priority (boost ~3x via repetition)
    parts.push(`filename:${lowerTerm}*`);
    parts.push(`filename:${lowerTerm}*`);
    parts.push(`filename:${lowerTerm}*`);

    // Alt text (boost ~2x)
    parts.push(`alt:${lowerTerm}*`);
    parts.push(`alt:${lowerTerm}*`);

    // AI-generated caption (boost ~2x for semantic search)
    parts.push(`ai_caption:${lowerTerm}*`);
    parts.push(`ai_caption:${lowerTerm}*`);

    // AI-generated labels (boost ~1.5x)
    parts.push(`ai_labels:${lowerTerm}*`);
    parts.push(`ai_labels:${lowerTerm}*`);

    // Tags and album
    parts.push(`tags_csv:${lowerTerm}*`);
    parts.push(`album_slug:${lowerTerm}*`);

    // For longer terms (≥3 chars), also add partial prefix for typo tolerance
    if (term.length >= 3) {
      const partial = term.slice(0, Math.floor(term.length * 0.7));
      parts.push(`filename:${partial}*`);
    }

    return `(${parts.join(' OR ')})`;
  });

  // Join all terms with AND - all terms must match somewhere
  return termQueries.join(' AND ');
}

/**
 * Convert database image row to API resource
 */
export function imageToResource(
  image: Image,
  tags: string[],
  cdnHost: string,
  is_favourited: boolean = false
): ImageResource {
  const variantsReady = parseJsonSafe<VariantPreset[]>(image.variants_ready, []);

  // Build variant URLs for ready variants
  const variantUrls: Record<string, string> = {};
  for (const variant of variantsReady) {
    // eslint-disable-next-line security/detect-object-injection -- Safe: variant is from parsed VariantPreset array
    variantUrls[variant] = buildCdnUrl(
      cdnHost,
      image.owner,
      image.album_slug,
      image.filename,
      variant
    );
  }

  return {
    id: image.id,
    owner: image.owner,
    filename: image.filename,
    album: image.album_slug,
    tags,
    urls: {
      default: buildCdnUrl(cdnHost, image.owner, image.album_slug, image.filename),
      variants: variantUrls,
      original: `r2://${buildR2Key(image.owner, image.album_slug, image.filename)}`,
    },
    upload: null, // Only set during creation
    info: {
      content_type: image.content_type,
      size_bytes: image.size_bytes,
      width: image.width,
      height: image.height,
    },
    status: {
      uploaded: Boolean(image.uploaded),
      deleted_at: image.deleted_at,
      variants_ready: variantsReady,
      is_encrypted: Boolean(image.is_encrypted),
    },
    alt: image.alt,
    nsfw: Boolean(image.nsfw),
    license: image.license,
    visibility: (image.visibility || 'unlisted') as 'public' | 'private' | 'unlisted',
    permission: (image.permission || 'inherit') as 'public' | 'private' | 'inherit', // Deprecated: Use visibility instead
    expiration_date: image.expiration_date,
    is_private: Boolean(image.is_private),
    is_favourited,
    created_at: image.created_at,
    updated_at: image.updated_at,
  };
}
