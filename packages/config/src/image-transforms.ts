/**
 * Image Transformation Configuration
 *
 * Defines all available Cloudflare Image Resizing options.
 * These are used by the CDN to transform images on-demand.
 *
 * @see https://developers.cloudflare.com/images/transform-images/transform-via-workers/
 */

// ============================================================================
// Fit Modes
// ============================================================================

/**
 * How the image should be resized to fit the dimensions
 *
 * - `scale-down`: Shrink to fit, never enlarge (default, preserves aspect ratio)
 * - `contain`: Fit within dimensions, preserving aspect ratio (may letterbox)
 * - `cover`: Fill dimensions, cropping if needed (no empty space)
 * - `crop`: Same as cover, but allows gravity positioning
 * - `pad`: Fit within dimensions, padding with background color
 * - `squeeze`: Stretch/compress to exact dimensions (distorts image)
 */
export const IMAGE_FIT_MODES = [
  'scale-down',
  'contain',
  'cover',
  'crop',
  'pad',
  'squeeze',
] as const;

export type ImageFitMode = (typeof IMAGE_FIT_MODES)[number];

/** Default fit mode for transformations */
export const DEFAULT_FIT_MODE: ImageFitMode = 'scale-down';

// ============================================================================
// Output Formats
// ============================================================================

/**
 * Output image format
 *
 * - `avif`: AVIF format (best compression, newer browsers)
 * - `webp`: WebP format (good compression, wide support)
 * - `jpeg`: JPEG format (universal support)
 * - `baseline-jpeg`: Progressive JPEG (loads incrementally)
 * - `png`: PNG format (lossless, transparency)
 * - `png-force`: Always PNG (even if input is JPEG)
 * - `svg`: SVG format
 * - `json`: Returns image metadata as JSON (no image data)
 *
 * Note: For automatic format negotiation based on Accept header,
 * omit the format option entirely - Cloudflare will auto-negotiate.
 */
export const IMAGE_FORMATS = [
  'avif',
  'webp',
  'jpeg',
  'baseline-jpeg',
  'png',
  'png-force',
  'svg',
  'json',
] as const;

export type ImageFormat = (typeof IMAGE_FORMATS)[number];

/**
 * Default output format
 * When undefined, Cloudflare auto-negotiates based on Accept header
 */
export const DEFAULT_IMAGE_FORMAT: ImageFormat | undefined = undefined;

// ============================================================================
// Gravity / Focus Points
// ============================================================================

/**
 * Where to focus when cropping
 *
 * - `auto`: Smart cropping (detects important areas)
 * - `face`: Focus on detected faces
 * - `left`, `right`, `top`, `bottom`: Align to edge
 * - `{x, y}`: Custom coordinates (0.0-1.0)
 */
export const IMAGE_GRAVITY_PRESETS = [
  'auto',
  'face',
  'left',
  'right',
  'top',
  'bottom',
  'center',
] as const;

export type ImageGravityPreset = (typeof IMAGE_GRAVITY_PRESETS)[number];

/** Custom gravity coordinates (0.0 = left/top, 1.0 = right/bottom) */
export interface ImageGravityCoordinates {
  x: number;
  y: number;
}

export type ImageGravity = ImageGravityPreset | ImageGravityCoordinates;

/** Default gravity for cropping */
export const DEFAULT_GRAVITY: ImageGravityPreset = 'auto';

// ============================================================================
// Quality Settings
// ============================================================================

/**
 * Quality presets for different use cases
 */
export const IMAGE_QUALITY_PRESETS = {
  /** Maximum quality, larger file size */
  max: 100,
  /** High quality for hero images */
  high: 90,
  /** Default quality, good balance */
  default: 85,
  /** Medium quality for thumbnails */
  medium: 75,
  /** Low quality for previews/placeholders */
  low: 60,
  /** Minimum quality for tiny placeholders */
  min: 40,
} as const;

export type ImageQualityPreset = keyof typeof IMAGE_QUALITY_PRESETS;

/** Quality range (1-100) */
export const IMAGE_QUALITY_MIN = 1;
export const IMAGE_QUALITY_MAX = 100;

/** Default quality */
export const DEFAULT_IMAGE_QUALITY = IMAGE_QUALITY_PRESETS.default;

// ============================================================================
// Metadata Handling
// ============================================================================

/**
 * How to handle image metadata (EXIF, etc.)
 *
 * - `none`: Strip all metadata (smallest file, privacy)
 * - `copyright`: Keep only copyright info
 * - `keep`: Preserve all metadata
 */
export const IMAGE_METADATA_OPTIONS = ['none', 'copyright', 'keep'] as const;

export type ImageMetadataOption = (typeof IMAGE_METADATA_OPTIONS)[number];

/** Default metadata handling (strip for privacy/size) */
export const DEFAULT_METADATA_OPTION: ImageMetadataOption = 'none';

// ============================================================================
// Rotation & Flip
// ============================================================================

/** Allowed rotation angles (degrees clockwise) */
export const IMAGE_ROTATION_ANGLES = [0, 90, 180, 270] as const;

export type ImageRotation = (typeof IMAGE_ROTATION_ANGLES)[number];

/**
 * Flip directions
 * - `h`: Horizontal (mirror)
 * - `v`: Vertical (upside down)
 * - `hv`: Both (180° rotation alternative)
 */
export const IMAGE_FLIP_OPTIONS = ['h', 'v', 'hv'] as const;

export type ImageFlip = (typeof IMAGE_FLIP_OPTIONS)[number];

// ============================================================================
// Effects
// ============================================================================

/** Blur radius range */
export const BLUR_MIN = 1;
export const BLUR_MAX = 250;

/** Sharpen range */
export const SHARPEN_MIN = 0;
export const SHARPEN_MAX = 10;

/** Color adjustment factor (1.0 = no change) */
export const COLOR_FACTOR_DEFAULT = 1.0;

// ============================================================================
// Size Limits
// ============================================================================

/** Maximum allowed dimensions */
export const IMAGE_SIZE_LIMITS = {
  /** Minimum width/height in pixels */
  minDimension: 1,
  /** Maximum width in pixels */
  maxWidth: 4096,
  /** Maximum height in pixels */
  maxHeight: 4096,
  /** Maximum DPR (device pixel ratio) */
  maxDpr: 3,
} as const;

/** Default DPR */
export const DEFAULT_DPR = 1;

// ============================================================================
// Complete Transform Options Type
// ============================================================================

/**
 * Complete image transformation options
 * Maps directly to Cloudflare's cf.image options
 */
export interface ImageTransformOptions {
  // Dimensions
  width?: number;
  height?: number;
  dpr?: number;
  fit?: ImageFitMode;

  // Format & Quality
  format?: ImageFormat;
  quality?: number;
  compression?: 'fast';

  // Cropping & Positioning
  gravity?: ImageGravity;
  zoom?: number;
  trim?: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
    width?: number;
    height?: number;
  };

  // Rotation & Flip
  rotate?: ImageRotation;
  flip?: ImageFlip;

  // Effects
  blur?: number;
  sharpen?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  gamma?: number;

  // Visual Elements
  background?: string;
  border?: {
    color: string;
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
    width?: number;
  };

  // Animation
  anim?: boolean;

  // Metadata
  metadata?: ImageMetadataOption;

  // AI Features
  segment?: 'foreground';
}

/**
 * Cloudflare fetch options with image transformation
 */
export interface CloudflareImageFetchOptions {
  cf: {
    image: ImageTransformOptions;
  };
}

// ============================================================================
// Transform Option Defaults
// ============================================================================

/**
 * Default transformation options applied to all variants
 */
export const DEFAULT_TRANSFORM_OPTIONS: Partial<ImageTransformOptions> = {
  fit: DEFAULT_FIT_MODE,
  format: DEFAULT_IMAGE_FORMAT,
  quality: DEFAULT_IMAGE_QUALITY,
  metadata: DEFAULT_METADATA_OPTION,
} as const;

// ============================================================================
// Validation Helpers
// ============================================================================

/** Check if a fit mode is valid */
export function isValidFitMode(fit: string): fit is ImageFitMode {
  return IMAGE_FIT_MODES.includes(fit as ImageFitMode);
}

/** Check if a format is valid */
export function isValidFormat(format: string): format is ImageFormat {
  return IMAGE_FORMATS.includes(format as ImageFormat);
}

/** Check if a gravity preset is valid */
export function isValidGravityPreset(gravity: string): gravity is ImageGravityPreset {
  return IMAGE_GRAVITY_PRESETS.includes(gravity as ImageGravityPreset);
}

/** Check if dimensions are within limits */
export function isValidDimension(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= IMAGE_SIZE_LIMITS.minDimension &&
    value <= Math.max(IMAGE_SIZE_LIMITS.maxWidth, IMAGE_SIZE_LIMITS.maxHeight)
  );
}

/** Check if quality is valid */
export function isValidQuality(quality: number): boolean {
  return quality >= IMAGE_QUALITY_MIN && quality <= IMAGE_QUALITY_MAX;
}

/** Check if blur is valid */
export function isValidBlur(blur: number): boolean {
  return blur >= BLUR_MIN && blur <= BLUR_MAX;
}

/** Check if sharpen is valid */
export function isValidSharpen(sharpen: number): boolean {
  return sharpen >= SHARPEN_MIN && sharpen <= SHARPEN_MAX;
}

/** Check if rotation is valid */
export function isValidRotation(rotation: number): rotation is ImageRotation {
  return IMAGE_ROTATION_ANGLES.includes(rotation as ImageRotation);
}

/** Clamp a value to a range */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Clamp quality to valid range */
export function clampQuality(quality: number): number {
  return clamp(Math.round(quality), IMAGE_QUALITY_MIN, IMAGE_QUALITY_MAX);
}

/** Clamp dimension to valid range */
export function clampDimension(dimension: number): number {
  return clamp(
    Math.round(dimension),
    IMAGE_SIZE_LIMITS.minDimension,
    Math.max(IMAGE_SIZE_LIMITS.maxWidth, IMAGE_SIZE_LIMITS.maxHeight)
  );
}
