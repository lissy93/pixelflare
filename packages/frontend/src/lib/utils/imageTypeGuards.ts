import type { ImageResource } from '$shared/types';

/**
 * Type guard to check if image has all required properties for URL generation
 */
export function hasRequiredImageProperties(
  image: ImageResource | null | undefined
): image is ImageResource & {
  filename: string;
  id: string;
  owner: string;
  album: string;
} {
  return !!(
    image &&
    typeof image.filename === 'string' &&
    image.filename.length > 0 &&
    typeof image.id === 'string' &&
    image.id.length > 0 &&
    typeof image.owner === 'string' &&
    image.owner.length > 0 &&
    typeof image.album === 'string' &&
    image.album.length > 0
  );
}

/**
 * Type guard to check if image has valid dimensions
 */
export function hasImageDimensions(
  image: ImageResource | null | undefined
): image is ImageResource & {
  info: {
    width: number;
    height: number;
  };
} {
  return !!(
    image?.info?.width &&
    image?.info?.height &&
    typeof image.info.width === 'number' &&
    typeof image.info.height === 'number' &&
    image.info.width > 0 &&
    image.info.height > 0
  );
}

/**
 * Type guard to check if image has a valid content type
 */
export function hasImageFormat(image: ImageResource | null | undefined): image is ImageResource & {
  info: {
    content_type: string;
  };
} {
  return !!(
    image?.info?.content_type &&
    typeof image.info.content_type === 'string' &&
    image.info.content_type.startsWith('image/')
  );
}

/**
 * Type guard to check if image has valid URLs
 */
export function hasValidImageUrls(
  image: ImageResource | null | undefined
): image is ImageResource & {
  urls: {
    default: string;
  };
} {
  return !!(
    image?.urls?.default &&
    typeof image.urls.default === 'string' &&
    image.urls.default.length > 0
  );
}

/** Get the longest side of the image in pixels */
export function getImageLongestSide(image: ImageResource | null | undefined): number {
  if (!hasImageDimensions(image)) {
    return 0;
  }
  return Math.max(image.info.width, image.info.height);
}

/** Check if image exceeds Cloudflare's processing limits (>12,000px or >70MB) */
export function isImageTooLargeForProcessing(image: ImageResource | null | undefined): boolean {
  if (!image) return false;

  const longestSide = getImageLongestSide(image);
  if (longestSide > 12000) {
    return true;
  }

  const size = image?.info?.size_bytes;
  if (size && size > 70 * 1024 * 1024) {
    return true;
  }

  return false;
}

/** Check if image is too large to convert to AVIF (>1,200px longest side) */
export function isImageTooLargeForAVIF(image: ImageResource | null | undefined): boolean {
  const longestSide = getImageLongestSide(image);
  return longestSide > 1200;
}

/** Check if source format can be converted to target format */
export function canConvertToFormat(
  image: ImageResource | null | undefined,
  targetFormat: string
): boolean {
  if (!hasImageFormat(image)) {
    return true;
  }

  const sourceType = image.info.content_type;

  if (targetFormat === 'png') {
    return sourceType === 'image/png';
  }

  return true;
}

/** Check if image is SVG format */
export function isSVGImage(image: ImageResource | null | undefined): boolean {
  if (!hasImageFormat(image)) {
    return false;
  }
  return image.info.content_type === 'image/svg+xml';
}

/** Check if image is animated (GIF or WebP) */
export function isAnimatedImage(image: ImageResource | null | undefined): boolean {
  if (!hasImageFormat(image)) {
    return false;
  }
  const contentType = image.info.content_type;
  return contentType === 'image/gif' || contentType === 'image/webp';
}
