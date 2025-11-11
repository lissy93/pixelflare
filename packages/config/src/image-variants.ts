/**
 * Image variant configuration
 */

/** Available image variant presets */
export const VARIANT_PRESETS = [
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
export const DEFAULT_VARIANT: VariantPreset = 'w1024';

/** Variant configuration mapping */
export const VARIANT_CONFIG: Record<
  VariantPreset,
  {
    width?: number;
    height?: number;
    fit?: 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad';
    description: string;
  }
> = {
  w128: { width: 128, fit: 'scale-down', description: 'Max width 128px' },
  w256: { width: 256, fit: 'scale-down', description: 'Max width 256px' },
  w512: { width: 512, fit: 'scale-down', description: 'Max width 512px' },
  w1024: { width: 1024, fit: 'scale-down', description: 'Max width 1024px' },
  w1536: { width: 1536, fit: 'scale-down', description: 'Max width 1536px' },
  w2048: { width: 2048, fit: 'scale-down', description: 'Max width 2048px' },
  thumb: { width: 128, height: 128, fit: 'cover', description: 'Square thumbnail 128×128' },
  'og-image': { width: 1200, height: 630, fit: 'cover', description: 'Social media card 1200×630' },
};
