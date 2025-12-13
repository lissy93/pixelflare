/**
 * Image variant size options for embed codes and image display
 */
import { VARIANT_PRESETS, VARIANT_CONFIG, type VariantPreset } from '@pixflare/config';

export interface VariantSizeOption {
  value: string;
  label: string;
}

/**
 * Size options for UI dropdowns/selects
 * Includes "Original" option, plus all variant presets (excluding 'original' to avoid duplicate)
 */
export const SIZE_OPTIONS: VariantSizeOption[] = [
  { value: 'original', label: 'Original - Full resolution' },
  ...VARIANT_PRESETS.filter((preset: VariantPreset) => preset !== 'original').map(
    (preset: VariantPreset) => ({
      value: preset,
      label: VARIANT_CONFIG[preset].label,
    })
  ),
];
