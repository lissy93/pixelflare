/**
 * Custom Transform Field Definitions
 * Shared configuration for custom variant builder UI and validation
 */

export interface CustomTransformFieldOption {
  value: string;
  label: string;
  icon?: string;
}

export interface CustomTransformField {
  key: string;
  label: string;
  type: 'number' | 'select' | 'color' | 'text' | 'range' | 'toggle' | 'segmented' | 'toggleGroup';
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: CustomTransformFieldOption[];
  cols?: number; // Number of columns to span (out of 6)
  showValue?: boolean;
  tooltip?: string;
}

export interface CustomTransformSeparator {
  type: 'separator';
  label: string;
}

export type CustomTransformFieldOrSeparator = CustomTransformField | CustomTransformSeparator;

export const CUSTOM_TRANSFORM_FIELDS: CustomTransformFieldOrSeparator[] = [
  {
    key: 'w',
    label: 'Width (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1,
    max: 4096,
    cols: 3,
    tooltip: 'Target width in pixels. Leave empty to maintain aspect ratio.',
  },
  {
    key: 'h',
    label: 'Height (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1,
    max: 4096,
    cols: 3,
    tooltip: 'Target height in pixels. Leave empty to maintain aspect ratio.',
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
      { value: 'squeeze', label: 'Squeeze' },
    ],
    cols: 3,
    tooltip: 'How the image should be resized to fit the specified dimensions.',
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
    cols: 3,
    tooltip: 'Focus point for cropping. Face detection automatically focuses on detected faces.',
  },
  {
    key: 'trim',
    label: 'Trim Margins',
    type: 'text',
    placeholder: 'top;right;bottom;left (e.g., 10;10;10;10)',
    cols: 6,
    tooltip: 'Crop pixels from the edges. Format: top:N,right:N,bottom:N,left:N',
  },
  {
    type: 'separator',
    label: 'Orientation',
  },
  {
    key: 'r',
    label: 'Rotation',
    type: 'segmented',
    options: [
      { value: '', label: '0°' },
      { value: '90', label: '90°' },
      { value: '180', label: '180°' },
      { value: '270', label: '270°' },
    ],
    cols: 3,
    tooltip: 'Rotate the image clockwise by the specified degrees.',
  },
  {
    key: 'flip',
    label: 'Flip',
    type: 'toggleGroup',
    options: [
      { value: 'h', label: 'Horizontal', icon: 'FlipHorizontal2' },
      { value: 'v', label: 'Vertical', icon: 'FlipVertical2' },
    ],
    cols: 3,
    tooltip: 'Mirror the image horizontally and/or vertically.',
  },
  {
    type: 'separator',
    label: 'Color & Effects',
  },
  {
    key: 'br',
    label: 'Brightness (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip: 'Adjust brightness. 1.0 is normal, below darkens, above brightens.',
  },
  {
    key: 'co',
    label: 'Contrast (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip: 'Adjust contrast. 1.0 is normal, below reduces, above increases contrast.',
  },
  {
    key: 'sat',
    label: 'Saturation (0-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip: 'Adjust color saturation. 0 is grayscale, 1.0 is normal, 2.0 is highly saturated.',
  },
  {
    key: 'gam',
    label: 'Gamma (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip: 'Adjust gamma correction. Values below 1.0 darken, above 1.0 brighten midtones.',
  },
  {
    key: 'sharpen',
    label: 'Sharpen (0-10)',
    type: 'number',
    placeholder: '0',
    min: 0,
    max: 10,
    cols: 2,
    tooltip: 'Sharpen the image. Higher values increase sharpness.',
  },
  {
    key: 'blur',
    label: 'Blur (1-250)',
    type: 'number',
    placeholder: '0',
    min: 1,
    max: 250,
    cols: 2,
    tooltip: 'Apply Gaussian blur. Higher values create more blur.',
  },
  {
    type: 'separator',
    label: 'Background',
  },
  {
    key: 'segment',
    label: 'Background Removal',
    type: 'toggle',
    cols: 3,
    tooltip: 'Use AI to automatically remove the background, making it transparent.',
  },
  {
    key: 'bg',
    label: 'Background Color',
    type: 'color',
    placeholder: 'transparent',
    cols: 3,
    tooltip: 'Fill transparent areas or add padding with this color (hex format).',
  },
  {
    type: 'separator',
    label: 'Output',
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
      { value: 'baseline-jpeg', label: 'Baseline JPEG' },
      { value: 'png', label: 'PNG' },
    ],
    cols: 3,
    tooltip: 'Output image format. Auto selects the best format based on browser support.',
  },
  {
    key: 'meta',
    label: 'Metadata',
    type: 'select',
    options: [
      { value: '', label: 'None (Strip All)' },
      { value: 'copyright', label: 'Keep Copyright Only' },
      { value: 'keep', label: 'Keep All Metadata' },
    ],
    cols: 3,
    tooltip: 'Control whether EXIF metadata is preserved in the output image.',
  },
  {
    key: 'q',
    label: 'Quality',
    type: 'range',
    placeholder: '85',
    min: 1,
    max: 100,
    step: 1,
    cols: 6,
    showValue: true,
    tooltip: 'Compression quality (1-100). Higher values mean better quality but larger file size.',
  },
];
