/**
 * Utilities for generating SEO-optimized descriptions
 */

/**
 * Sanitizes text for use in meta tags by removing HTML and limiting length
 */
function sanitizeForMeta(text: string, maxLength: number = 160): string {
  return text
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim()
    .slice(0, maxLength);
}

/**
 * Generates a description for an image using available metadata
 * Hierarchy: custom alt text > AI description > filename-based
 */
export function buildImageDescription(params: {
  filename: string;
  alt?: string | null;
  albumTitle: string;
  displayName: string;
  siteName?: string;
  width?: number | null;
  height?: number | null;
}): string {
  const { filename, alt, albumTitle, displayName, siteName = 'Pixelflare', width, height } = params;

  const description = alt && alt.trim() ? alt : `Image from ${albumTitle}`;
  const dimensions = width && height ? ` (${width}×${height})` : '';

  return sanitizeForMeta(
    `"${filename}" by ${displayName} on ${siteName}. ${description}${dimensions}`
  );
}

/**
 * Generates a description for an album using available metadata
 */
export function buildAlbumDescription(params: {
  albumTitle: string;
  description?: string | null;
  imageCount: number;
  displayName: string;
  siteName?: string;
}): string {
  const { albumTitle, description, imageCount, displayName, siteName = 'Pixelflare' } = params;

  const desc = description && description.trim() ? `${description} - ` : '';

  const imageText = imageCount === 1 ? '1 image' : `${imageCount} images`;

  return sanitizeForMeta(
    `${desc}View ${imageText} in "${albumTitle}" by ${displayName} on ${siteName}.`
  );
}

/**
 * Generates a description for a profile using available metadata
 */
export function buildProfileDescription(params: {
  displayName: string;
  username: string;
  bio?: string | null;
  albumCount: number;
  imageCount: number;
  siteName?: string;
}): string {
  const { displayName, username, bio, albumCount, imageCount, siteName = 'Pixelflare' } = params;

  const bioSnippet = bio && bio.trim() ? `${sanitizeForMeta(bio, 80)} - ` : '';

  const albumText = albumCount === 1 ? '1 album' : `${albumCount} albums`;
  const imageText = imageCount === 1 ? '1 image' : `${imageCount} images`;

  return sanitizeForMeta(
    `${bioSnippet}${displayName} (@${username})'s public profile with ${albumText} and ${imageText} on ${siteName}.`
  );
}
