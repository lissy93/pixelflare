/**
 * Image variant size options for embed codes and image display
 */
import { VARIANT_PRESETS, VARIANT_CONFIG, type VariantPreset } from '@pixflare/config';

export interface VariantSizeOption {
  value: string | null;
  label: string;
}

/**
 * Size options for UI dropdowns/selects
 * Includes "Original" option with null value, plus all variant presets
 */
export const SIZE_OPTIONS: VariantSizeOption[] = [
  { value: null, label: 'Original — Full resolution' },
  ...VARIANT_PRESETS.map((preset: VariantPreset) => ({
    value: preset,
    label: VARIANT_CONFIG[preset].label,
  })),
];
