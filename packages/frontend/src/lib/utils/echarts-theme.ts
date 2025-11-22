/**
 * ECharts Theme Utilities
 *
 * Extracts DaisyUI theme colors for use in ECharts visualizations.
 * Colors are read from computed styles of temporary elements.
 */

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
  const clamp = (value: number, min = 0, max = 255) =>
    Math.min(max, Math.max(min, value));

	const color = inputColor.trim().toLowerCase();
	const amount = inputAmount / 100;

	// Determine color format
	const hexMatch = color.startsWith('#') ? color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i) : null;
	const rgbMatch = color.startsWith('rgb') ? color.match(/rgba?\(([^)]+)\)/i) : null;
	const oklchMatch = color.startsWith('oklch') ? color.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/i) : null;

	const colorFormat = hexMatch ? 'hex' : rgbMatch ? 'rgb' : oklchMatch ? 'oklch' : null;
	if (!colorFormat) {
		console.warn(`adjustColor: unsupported color format "${color}"`);
		return fallback || color;
	}

  try {
    // Handle hex colors (#RGB or #rrggbb)
    if (colorFormat === 'hex') {
      const rawHex = color.length === 4
        ? [...color.slice(1)].map(hex => hex + hex).join('')
        : color.slice(1);
      const pairs = rawHex.match(/.{2}/g);
      if (!pairs) throw 0;
      const adjusted = pairs
        .map(pair => parseInt(pair, 16))
        .map(num => clamp(num + 255 * amount));
      return '#' + adjusted.map(num => num.toString(16).padStart(2, '0')).join('');
    }

    // Handle rgb and rgba colors
    if (colorFormat === 'rgb') {
      const parts = rgbMatch![1].split(',').map(v => +v.trim());
      if (parts.length < 3) throw 0;
      const [r, g, b, a] = parts;
      const adjusted = [r, g, b].map(num => clamp(num + 255 * amount));
      return a === undefined
        ? `rgb(${adjusted.join(',')})`
        : `rgba(${adjusted.join(',')},${clamp(a, 0, 1)})`;
    }

    // Handle oklch colors lightness only
    const oklchMatch = color.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/i);
    if (colorFormat === 'oklch') {
      const [, L, C, H] = oklchMatch!;
      const lightness = Math.min(1, Math.max(0, +L + (amount)));
      return `oklch(${lightness} ${C} ${H})`;
    }
  } catch {}

  console.warn(`adjustColor: unsupported or invalid color "${color}"`);
  return fallback || color;
};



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
	};
}

/**
 * Get a color palette for multi-series charts
 * Uses vibrant Tailwind colors (all 400 variants)
 */
export function getChartColorPalette(): string[] {
	return [
		getColorFromClass('bg-pink-400'),
		getColorFromClass('bg-purple-400'),
		getColorFromClass('bg-blue-400'),
		getColorFromClass('bg-cyan-400'),
		getColorFromClass('bg-emerald-400'),
		getColorFromClass('bg-green-400'),
		getColorFromClass('bg-yellow-400'),
		getColorFromClass('bg-orange-400'),
	];
}

/**
 * Get lighter variants of the color palette for hover states
 */
export function getChartColorPaletteLighter(): string[] {
	return [
		getColorFromClass('bg-pink-300'),
		getColorFromClass('bg-purple-300'),
		getColorFromClass('bg-blue-300'),
		getColorFromClass('bg-cyan-300'),
		getColorFromClass('bg-emerald-300'),
		getColorFromClass('bg-green-300'),
		getColorFromClass('bg-yellow-300'),
		getColorFromClass('bg-orange-300'),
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
