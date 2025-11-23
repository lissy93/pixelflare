/**
 * Image Variant Presets
 *
 * Predefined image transformation configurations for common use cases.
 * Uses the transformation options defined in image-transforms.ts
 */

import type { ImageTransformOptions, ImageFitMode } from './image-transforms.js';
import { DEFAULT_TRANSFORM_OPTIONS } from './image-transforms.js';

// ============================================================================
// Variant Presets
// ============================================================================

/** Available image variant presets */
export const VARIANT_PRESETS = [
  'original',
  'w128',
  'w256',
  'w512',
  'w1024',
  'w1536',
  'w2048',
  'thumb',
  'og-image',
] as const;

export type VariantPreset = (typeof VARIANT_PRESETS)[number];

/** Default variant served when no variant is specified */
export const DEFAULT_VARIANT: VariantPreset = 'original';

// ============================================================================
// Variant Configuration
// ============================================================================

/**
 * Extended variant config with description and transform options
 */
export interface VariantConfig {
  /** Human-readable description */
  description: string;
  /** Short label for UI display (e.g., "Large — 1024px") */
  label: string;
  /** Cloudflare image transformation options */
  transform: ImageTransformOptions;
}

/**
 * Variant configuration mapping
 * Each preset maps to a complete transformation configuration
 */
export const VARIANT_CONFIG: Record<VariantPreset, VariantConfig> = {
  original: {
    description: 'Original image (no transformation)',
    label: 'Original — Full resolution',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      // No width/height means no transformation
    },
  },
  w128: {
    description: 'Max width 128px',
    label: 'Tiny — 128px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 128,
      fit: 'scale-down',
    },
  },
  w256: {
    description: 'Max width 256px',
    label: 'Small — 256px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 256,
      fit: 'scale-down',
    },
  },
  w512: {
    description: 'Max width 512px',
    label: 'Medium — 512px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 512,
      fit: 'scale-down',
    },
  },
  w1024: {
    description: 'Max width 1024px',
    label: 'Large — 1024px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 1024,
      fit: 'scale-down',
    },
  },
  w1536: {
    description: 'Max width 1536px',
    label: 'X-Large — 1536px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 1536,
      fit: 'scale-down',
    },
  },
  w2048: {
    description: 'Max width 2048px',
    label: 'XX-Large — 2048px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 2048,
      fit: 'scale-down',
    },
  },
  thumb: {
    description: 'Square thumbnail 128×128',
    label: 'Thumbnail — 128×128',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 128,
      height: 128,
      fit: 'cover',
      gravity: 'auto',
    },
  },
  'og-image': {
    description: 'Social media card 1200×630',
    label: 'Social — 1200×630',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 1200,
      height: 630,
      fit: 'cover',
      gravity: 'auto',
    },
  },
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get transform options for a variant preset
 */
export function getVariantTransform(variant: VariantPreset): ImageTransformOptions {
  return VARIANT_CONFIG[variant].transform;
}

/**
 * Get label for a variant preset (for UI display)
 */
export function getVariantLabel(variant: VariantPreset): string {
  return VARIANT_CONFIG[variant].label;
}

/**
 * Size option type for UI dropdowns/selects
 */
export interface VariantSizeOption {
  value: string | null;
  label: string;
}

/**
 * Size options for UI dropdowns/selects
 * Includes "Original" option with null value, plus all variant presets
 */
export const VARIANT_SIZE_OPTIONS: VariantSizeOption[] = [
  { value: null, label: 'Original — Full resolution' },
  ...VARIANT_PRESETS.map((preset) => ({
    value: preset,
    label: VARIANT_CONFIG[preset].label,
  })),
];

/**
 * Check if a string is a valid variant preset
 */
export function isValidVariantPreset(value: string): value is VariantPreset {
  return VARIANT_PRESETS.includes(value as VariantPreset);
}

// ============================================================================
// Backwards Compatibility
// ============================================================================

/**
 * @deprecated Use VARIANT_CONFIG[preset].transform instead
 * Legacy format for backwards compatibility
 */
export function getLegacyVariantConfig(variant: VariantPreset): {
  width?: number;
  height?: number;
  fit?: ImageFitMode;
  description: string;
} {
  const config = VARIANT_CONFIG[variant];
  return {
    width: config.transform.width,
    height: config.transform.height,
    fit: config.transform.fit,
    description: config.description,
  };
}
