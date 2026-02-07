import { mapToCloudflareFormat, isValidImageFormat, normalizeImageFormat } from './image-formats';
import type { ImageTransformOptions } from './image-transforms';
import {
  IMAGE_FIT_MODES,
  IMAGE_FORMATS,
  IMAGE_GRAVITY_PRESETS,
  IMAGE_ROTATION_ANGLES,
  IMAGE_FLIP_OPTIONS,
  IMAGE_METADATA_OPTIONS,
  IMAGE_QUALITY_MIN,
  IMAGE_QUALITY_MAX,
  BLUR_MIN,
  BLUR_MAX,
  SHARPEN_MIN,
  SHARPEN_MAX,
} from './image-transforms';

// Rate limiting constants moved to api.ts for centralization
// CUSTOM_TRANSFORM_RATE_LIMIT, CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS, and MAX_CUSTOM_VARIANTS_PER_IMAGE
// are now exported from api.ts

export const MAX_DIMENSION = 4096;
export const MIN_DIMENSION = 1;

export const COLOR_FACTOR_MIN = 0.5;
export const COLOR_FACTOR_MAX = 2.0;
export const SATURATION_MIN = 0;
export const SATURATION_MAX = 2.0;

export const CUSTOM_PARAM_KEYS = [
  'w',
  'h',
  'fit',
  'q',
  'f',
  'g',
  'trim',
  'blur',
  'sharpen',
  'br',
  'co',
  'sat',
  'gam',
  'r',
  'flip',
  'bg',
  'meta',
  'segment',
] as const;

export type CustomParamKey = (typeof CUSTOM_PARAM_KEYS)[number];

export interface CustomTransformParams {
  w?: number;
  h?: number;
  fit?: string;
  q?: number;
  f?: string;
  g?: string;
  trim?: { top?: number; bottom?: number; left?: number; right?: number };
  blur?: number;
  sharpen?: number;
  br?: number;
  co?: number;
  sat?: number;
  gam?: number;
  r?: number;
  flip?: string;
  bg?: string;
  meta?: string;
  segment?: string;
}

function isValidHexColor(value: string): boolean {
  return /^[0-9a-fA-F]{6}$/.test(value);
}

function parseTrimValue(
  value: string
): { top?: number; bottom?: number; left?: number; right?: number } | null {
  const parts = value.split(',');
  const trim: { top?: number; bottom?: number; left?: number; right?: number } = {};
  const VALID_SIDES = ['top', 'bottom', 'left', 'right'] as const;
  const MAX_TRIM_PIXELS = 1000;

  for (const part of parts) {
    const [side, pixels] = part.split(':');

    if (!VALID_SIDES.includes(side as any)) {
      return null;
    }

    const num = parseInt(pixels, 10);
    if (isNaN(num) || num < 0 || num > MAX_TRIM_PIXELS) {
      return null;
    }

    trim[side as 'top' | 'bottom' | 'left' | 'right'] = num;
  }

  return Object.keys(trim).length > 0 ? trim : null;
}

function clampQuality(value: number): number {
  return Math.max(IMAGE_QUALITY_MIN, Math.min(IMAGE_QUALITY_MAX, value));
}

function clampBlur(value: number): number {
  return Math.max(BLUR_MIN, Math.min(BLUR_MAX, value));
}

function clampSharpen(value: number): number {
  return Math.max(SHARPEN_MIN, Math.min(SHARPEN_MAX, value));
}

function clampColorFactor(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampBrightness(value: number): number {
  return clampColorFactor(value, COLOR_FACTOR_MIN, COLOR_FACTOR_MAX);
}

function clampContrast(value: number): number {
  return clampColorFactor(value, COLOR_FACTOR_MIN, COLOR_FACTOR_MAX);
}

function clampSaturation(value: number): number {
  return clampColorFactor(value, SATURATION_MIN, SATURATION_MAX);
}

function clampGamma(value: number): number {
  return clampColorFactor(value, COLOR_FACTOR_MIN, COLOR_FACTOR_MAX);
}

export function parseCustomTransformParams(
  searchParams: Record<string, string | undefined>
): CustomTransformParams | null {
  const params: CustomTransformParams = {};
  let hasParams = false;

  const w = searchParams.w;
  if (w) {
    const width = parseInt(w, 10);
    if (isNaN(width) || width < MIN_DIMENSION || width > MAX_DIMENSION) return null;
    params.w = width;
    hasParams = true;
  }

  const h = searchParams.h;
  if (h) {
    const height = parseInt(h, 10);
    if (isNaN(height) || height < MIN_DIMENSION || height > MAX_DIMENSION) return null;
    params.h = height;
    hasParams = true;
  }

  const fit = searchParams.fit;
  if (fit) {
    if (!IMAGE_FIT_MODES.includes(fit as any)) return null;
    params.fit = fit;
    hasParams = true;
  }

  const q = searchParams.q;
  if (q) {
    const quality = parseInt(q, 10);
    if (isNaN(quality) || quality < 1 || quality > 100) return null;
    params.q = clampQuality(quality);
    hasParams = true;
  }

  const f = searchParams.f;
  if (f) {
    // Handle 'auto' special case
    if (f === 'auto') {
      params.f = 'auto';
      hasParams = true;
    } else {
      // Normalize format (handles jpg -> jpeg, case normalization, etc.)
      const normalized = normalizeImageFormat(f);
      if (!normalized) return null; // Invalid format

      // Validate against Cloudflare API formats (more permissive than URL formats)
      if (!IMAGE_FORMATS.includes(normalized as any)) return null;

      params.f = normalized;
      hasParams = true;
    }
  }

  const g = searchParams.g;
  if (g) {
    if (!IMAGE_GRAVITY_PRESETS.includes(g as any)) return null;
    params.g = g;
    hasParams = true;
  }

  const trim = searchParams.trim;
  if (trim) {
    const trimValue = parseTrimValue(trim);
    if (!trimValue) return null;
    params.trim = trimValue;
    hasParams = true;
  }

  const blur = searchParams.blur;
  if (blur) {
    const blurValue = parseInt(blur, 10);
    if (isNaN(blurValue)) return null;
    params.blur = clampBlur(blurValue);
    hasParams = true;
  }

  const sharpen = searchParams.sharpen;
  if (sharpen) {
    const sharpenValue = parseInt(sharpen, 10);
    if (isNaN(sharpenValue)) return null;
    params.sharpen = clampSharpen(sharpenValue);
    hasParams = true;
  }

  const br = searchParams.br;
  if (br) {
    const brightness = parseFloat(br);
    if (isNaN(brightness)) return null;
    params.br = clampBrightness(brightness);
    hasParams = true;
  }

  const co = searchParams.co;
  if (co) {
    const contrast = parseFloat(co);
    if (isNaN(contrast)) return null;
    params.co = clampContrast(contrast);
    hasParams = true;
  }

  const sat = searchParams.sat;
  if (sat) {
    const saturation = parseFloat(sat);
    if (isNaN(saturation)) return null;
    params.sat = clampSaturation(saturation);
    hasParams = true;
  }

  const gam = searchParams.gam;
  if (gam) {
    const gamma = parseFloat(gam);
    if (isNaN(gamma)) return null;
    params.gam = clampGamma(gamma);
    hasParams = true;
  }

  const r = searchParams.r;
  if (r) {
    const rotation = parseInt(r, 10);
    if (!IMAGE_ROTATION_ANGLES.includes(rotation as any)) return null;
    params.r = rotation;
    hasParams = true;
  }

  const flip = searchParams.flip;
  if (flip) {
    if (!IMAGE_FLIP_OPTIONS.includes(flip as any)) return null;
    params.flip = flip;
    hasParams = true;
  }

  const bg = searchParams.bg;
  if (bg) {
    if (!isValidHexColor(bg)) return null;
    params.bg = bg;
    hasParams = true;
  }

  const meta = searchParams.meta;
  if (meta) {
    if (!IMAGE_METADATA_OPTIONS.includes(meta as any)) return null;
    params.meta = meta;
    hasParams = true;
  }

  const segment = searchParams.segment;
  if (segment) {
    if (segment !== 'foreground') return null;
    params.segment = segment;
    hasParams = true;
  }

  return hasParams ? params : null;
}

export function buildCustomVariantKey(params: CustomTransformParams): string {
  const parts: string[] = [];

  if (params.w) parts.push(`w${params.w}`);
  if (params.h) parts.push(`h${params.h}`);
  if (params.fit) parts.push(`fit${params.fit}`);
  if (params.q) parts.push(`q${params.q}`);
  if (params.f) parts.push(`f${params.f}`);
  if (params.g) parts.push(`g${params.g}`);
  if (params.trim) {
    const trimParts: string[] = [];
    if (params.trim.top) trimParts.push(`t${params.trim.top}`);
    if (params.trim.bottom) trimParts.push(`b${params.trim.bottom}`);
    if (params.trim.left) trimParts.push(`l${params.trim.left}`);
    if (params.trim.right) trimParts.push(`r${params.trim.right}`);
    if (trimParts.length > 0) parts.push(`trim${trimParts.join('-')}`);
  }
  if (params.blur) parts.push(`blur${params.blur}`);
  if (params.sharpen) parts.push(`sharp${params.sharpen}`);
  if (params.br) parts.push(`br${params.br}`);
  if (params.co) parts.push(`co${params.co}`);
  if (params.sat) parts.push(`sat${params.sat}`);
  if (params.gam) parts.push(`gam${params.gam}`);
  if (params.r) parts.push(`r${params.r}`);
  if (params.flip) parts.push(`flip${params.flip}`);
  if (params.bg) parts.push(`bg${params.bg}`);
  if (params.meta) parts.push(`meta${params.meta}`);
  if (params.segment) parts.push(`seg${params.segment}`);

  return parts.join('-');
}

export function customParamsToImageTransformOptions(
  params: CustomTransformParams
): ImageTransformOptions {
  const options: ImageTransformOptions = {};

  if (params.w !== undefined) options.width = params.w;
  if (params.h !== undefined) options.height = params.h;
  if (params.fit) options.fit = params.fit as any;
  if (params.q !== undefined) options.quality = params.q;

  // Map format for Cloudflare compatibility (e.g., 'jpg' → 'jpeg')
  if (params.f) {
    if (params.f === 'auto') {
      options.format = undefined;
    } else if (isValidImageFormat(params.f)) {
      options.format = mapToCloudflareFormat(params.f) as any;
    } else {
      // For Cloudflare-specific formats like 'baseline-jpeg', pass through
      options.format = params.f as any;
    }
  }

  if (params.g) options.gravity = params.g as any;
  if (params.trim) options.trim = params.trim;
  if (params.blur !== undefined) options.blur = params.blur;
  if (params.sharpen !== undefined) options.sharpen = params.sharpen;
  if (params.br !== undefined) options.brightness = params.br;
  if (params.co !== undefined) options.contrast = params.co;
  if (params.sat !== undefined) options.saturation = params.sat;
  if (params.gam !== undefined) options.gamma = params.gam;
  if (params.r !== undefined) options.rotate = params.r as any;
  if (params.flip) options.flip = params.flip as any;
  if (params.bg) options.background = `#${params.bg}`;
  if (params.meta) options.metadata = params.meta as any;
  if (params.segment) options.segment = params.segment as any;

  return options;
}
