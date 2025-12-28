/**
 * Custom Transform Field Definitions
 * Shared configuration for custom variant builder UI and validation
 */

export interface CustomTransformFieldOption {
  value: string;
  label: string;
}

export interface CustomTransformField {
  key: string;
  label: string;
  type: 'number' | 'select' | 'color';
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: CustomTransformFieldOption[];
  grid?: 'full' | 'half';
}

export const CUSTOM_TRANSFORM_FIELDS: CustomTransformField[] = [
  {
    key: 'w',
    label: 'Width (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1,
    max: 9999,
    grid: 'half',
  },
  {
    key: 'h',
    label: 'Height (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1,
    max: 9999,
    grid: 'half',
  },
  {
    key: 'fit',
    label: 'Fit Mode',
    type: 'select',
    options: [
      { value: '', label: 'Default' },
      { value: 'scale-down', label: 'Scale Down' },
      { value: 'contain', label: 'Contain' },
      { value: 'cover', label: 'Cover' },
      { value: 'crop', label: 'Crop' },
      { value: 'pad', label: 'Pad' },
    ],
    grid: 'half',
  },
  {
    key: 'q',
    label: 'Quality',
    type: 'number',
    placeholder: '85',
    min: 1,
    max: 100,
    grid: 'half',
  },
  {
    key: 'f',
    label: 'Format',
    type: 'select',
    options: [
      { value: '', label: 'Auto' },
      { value: 'avif', label: 'AVIF' },
      { value: 'webp', label: 'WebP' },
      { value: 'jpeg', label: 'JPEG' },
      { value: 'png', label: 'PNG' },
    ],
    grid: 'half',
  },
  {
    key: 'g',
    label: 'Gravity',
    type: 'select',
    options: [
      { value: '', label: 'Auto' },
      { value: 'center', label: 'Center' },
      { value: 'face', label: 'Face' },
      { value: 'top', label: 'Top' },
      { value: 'bottom', label: 'Bottom' },
      { value: 'left', label: 'Left' },
      { value: 'right', label: 'Right' },
    ],
    grid: 'half',
  },
  {
    key: 'blur',
    label: 'Blur (1-250)',
    type: 'number',
    placeholder: '0',
    min: 1,
    max: 250,
    grid: 'half',
  },
  {
    key: 'sharpen',
    label: 'Sharpen (1-10)',
    type: 'number',
    placeholder: '0',
    min: 1,
    max: 10,
    grid: 'half',
  },
  {
    key: 'br',
    label: 'Brightness (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    grid: 'half',
  },
  {
    key: 'co',
    label: 'Contrast (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    grid: 'half',
  },
  {
    key: 'sat',
    label: 'Saturation (0-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0,
    max: 2.0,
    step: 0.1,
    grid: 'half',
  },
  {
    key: 'gam',
    label: 'Gamma (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    grid: 'half',
  },
  {
    key: 'r',
    label: 'Rotation',
    type: 'select',
    options: [
      { value: '', label: '0°' },
      { value: '90', label: '90°' },
      { value: '180', label: '180°' },
      { value: '270', label: '270°' },
    ],
    grid: 'half',
  },
  {
    key: 'flip',
    label: 'Flip',
    type: 'select',
    options: [
      { value: '', label: 'None' },
      { value: 'h', label: 'Horizontal' },
      { value: 'v', label: 'Vertical' },
      { value: 'hv', label: 'Both' },
    ],
    grid: 'half',
  },
  {
    key: 'bg',
    label: 'Background Color',
    type: 'color',
    placeholder: 'ffffff',
    grid: 'full',
  },
];
