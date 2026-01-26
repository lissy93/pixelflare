/**
 * ECharts Theme Utilities
 *
 * Extracts DaisyUI theme colors for use in ECharts visualizations.
 * Colors are read from computed styles of temporary elements.
 */

import { logger } from './logger';

/**
 * Get computed color from a Tailwind/DaisyUI class
 */
export const getColorFromClass = (className: string): string => {
  if (typeof document === 'undefined') return '#6366f1';
  const el = document.createElement('div');
  el.className = className;
  el.style.display = 'none';
  document.body.append(el);
  const color = getComputedStyle(el).backgroundColor;
  el.remove();
  return color;
};

/**
 * Takes an input color and darkens or lightens it by the given % amount
 * @param inputColor The color can be either hex, rgb, rgba or oklch format
 * @param amount The amount to adjust the color by, as a % (-100 to 100)
 * @param fallback Fallback color if input color is invalid (will just use original)
 * @returns
 */
export const adjustColor = (inputColor: string, inputAmount: number, fallback?: string): string => {
  const clamp = (value: number, min = 0, max = 255) => Math.min(max, Math.max(min, value));

  const color = inputColor.trim().toLowerCase();
  const amount = inputAmount / 100;

  // Determine color format
  const hexMatch = color.startsWith('#') ? color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i) : null;
  const rgbMatch = color.startsWith('rgb') ? color.match(/rgba?\(([^)]+)\)/i) : null;
  const oklchMatch = color.startsWith('oklch')
    ? color.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/i)
    : null;

  const colorFormat = hexMatch ? 'hex' : rgbMatch ? 'rgb' : oklchMatch ? 'oklch' : null;
  if (!colorFormat) {
    logger.warn('adjustColor: unsupported color format', { color });
    return fallback || color;
  }

  try {
    // Handle hex colors (#RGB or #rrggbb)
    if (colorFormat === 'hex') {
      const rawHex =
        color.length === 4 ? [...color.slice(1)].map((hex) => hex + hex).join('') : color.slice(1);
      const pairs = rawHex.match(/.{2}/g);
      if (!pairs) throw 0;
      const adjusted = pairs
        .map((pair) => parseInt(pair, 16))
        .map((num) => clamp(num + 255 * amount));
      return '#' + adjusted.map((num) => num.toString(16).padStart(2, '0')).join('');
    }

    // Handle rgb and rgba colors
    if (colorFormat === 'rgb') {
      const parts = rgbMatch![1].split(',').map((v) => +v.trim());
      if (parts.length < 3) throw 0;
      const [r, g, b, a] = parts;
      const adjusted = [r, g, b].map((num) => clamp(num + 255 * amount));
      return a === undefined
        ? `rgb(${adjusted.join(',')})`
        : `rgba(${adjusted.join(',')},${clamp(a, 0, 1)})`;
    }

    // Handle oklch colors lightness only
    const oklchMatch = color.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/i);
    if (colorFormat === 'oklch') {
      const [, L, C, H] = oklchMatch!;
      const lightness = Math.min(1, Math.max(0, +L + amount));
      return `oklch(${lightness} ${C} ${H})`;
    }
  } catch {
    // Color parsing failed, return fallback below
  }

  logger.warn('adjustColor: unsupported or invalid color', { color });
  return fallback || color;
};

export function oklchToHex(oklch: string, transparencyPercent?: number): string {
  const match = oklch.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/i);
  if (!match) return '#000000';

  const [_, lRaw, cRaw, hRaw] = match;
  let L = parseFloat(lRaw);
  const C = parseFloat(cRaw);
  let H = parseFloat(hRaw);

  if ([L, C, H].some(Number.isNaN)) return '#000000';
  if (L > 1) L /= 100;
  H = (H * Math.PI) / 180;

  const a = Math.cos(H) * C;
  const b = Math.sin(H) * C;

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;

  const rLinear = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLinear = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLinear = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  const toSrgb = (value: number) => {
    const v = value < 0 ? 0 : value > 1 ? 1 : value;
    return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  };

  const toHex = (value: number) => {
    const int = Math.round(toSrgb(value) * 255);
    return int.toString(16).padStart(2, '0');
  };

  const hex = `#${toHex(rLinear)}${toHex(gLinear)}${toHex(bLinear)}`;

  if (typeof transparencyPercent === 'number') {
    const clamped = Math.max(0, Math.min(100, transparencyPercent));
    const alpha = Math.round(((100 - clamped) / 100) * 255);
    return `${hex}${alpha.toString(16).padStart(2, '0')}`;
  }

  return hex;
}

/**
 * Get all DaisyUI theme colors for ECharts
 */
export function getEChartsTheme() {
  const primary = getColorFromClass('bg-primary');

  return {
    // Primary colors
    primary,
    primaryDarker: adjustColor(primary, -10),
    primaryLighter: adjustColor(primary, 10),
    primaryContent: getColorFromClass('bg-primary-content'),
    secondary: getColorFromClass('bg-secondary'),
    secondaryContent: getColorFromClass('bg-secondary-content'),
    accent: getColorFromClass('bg-accent'),
    accentContent: getColorFromClass('bg-accent-content'),
    neutral: getColorFromClass('bg-neutral'),
    neutralContent: getColorFromClass('bg-neutral-content'),

    // Base colors
    base100: getColorFromClass('bg-base-100'),
    base200: getColorFromClass('bg-base-200'),
    base300: getColorFromClass('bg-base-300'),
    baseContent: getColorFromClass('bg-base-content'),

    // Status colors
    info: getColorFromClass('bg-info'),
    success: getColorFromClass('bg-success'),
    warning: getColorFromClass('bg-warning'),
    error: getColorFromClass('bg-error'),

    indigo100: oklchToHex(getColorFromClass('bg-indigo-100')),
    indigo200: oklchToHex(getColorFromClass('bg-indigo-200')),
    indigo300: oklchToHex(getColorFromClass('bg-indigo-300')),
    indigo400: oklchToHex(getColorFromClass('bg-indigo-400')),
    indigo500: oklchToHex(getColorFromClass('bg-indigo-500')),
    indigo600: oklchToHex(getColorFromClass('bg-indigo-600')),
    indigo700: oklchToHex(getColorFromClass('bg-indigo-700')),
    indigo800: oklchToHex(getColorFromClass('bg-indigo-800')),
    indigo900: oklchToHex(getColorFromClass('bg-indigo-900')),
    indigoTransparent: oklchToHex(getColorFromClass('bg-indigo-100'), 50),
  };
}

/**
 * Get a color palette for multi-series charts
 * Uses vibrant Tailwind colors (all 400 variants)
 */
export function getChartColorPalette(): string[] {
  return [
    oklchToHex(getColorFromClass('bg-pink-400')),
    oklchToHex(getColorFromClass('bg-purple-400')),
    oklchToHex(getColorFromClass('bg-blue-400')),
    oklchToHex(getColorFromClass('bg-cyan-400')),
    oklchToHex(getColorFromClass('bg-emerald-400')),
    oklchToHex(getColorFromClass('bg-green-400')),
    oklchToHex(getColorFromClass('bg-yellow-400')),
    oklchToHex(getColorFromClass('bg-orange-400')),
  ];
}

/**
 * Get lighter variants of the color palette for hover states
 */
export function getChartColorPaletteLighter(): string[] {
  return [
    oklchToHex(getColorFromClass('bg-pink-300')),
    oklchToHex(getColorFromClass('bg-purple-300')),
    oklchToHex(getColorFromClass('bg-blue-300')),
    oklchToHex(getColorFromClass('bg-cyan-300')),
    oklchToHex(getColorFromClass('bg-emerald-300')),
    oklchToHex(getColorFromClass('bg-green-300')),
    oklchToHex(getColorFromClass('bg-yellow-300')),
    oklchToHex(getColorFromClass('bg-orange-300')),
  ];
}

/**
 * Get common ECharts configuration matching DaisyUI theme
 */
export function getEChartsBaseOptions() {
  const theme = getEChartsTheme();

  return {
    backgroundColor: 'transparent',
    color: getChartColorPalette(),
    textStyle: {
      fontFamily: 'inherit',
      color: theme.baseContent,
    },
    grid: {
      borderColor: theme.base300,
      containLabel: true,
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
    },
    tooltip: {
      backgroundColor: theme.base200,
      borderColor: theme.base300,
      textStyle: {
        color: theme.baseContent,
      },
    },
  };
}
