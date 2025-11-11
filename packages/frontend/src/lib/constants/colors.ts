/**
 * Tailwind color palette for tags
 * Uses -400 shade for consistency across the app
 */

export const TAG_COLORS = [
  { name: 'Gray', value: 'gray', class: 'bg-slate-400' },
  { name: 'Red', value: 'red', class: 'bg-red-400' },
  { name: 'Orange', value: 'orange', class: 'bg-orange-400' },
  { name: 'Amber', value: 'amber', class: 'bg-amber-400' },
  { name: 'Yellow', value: 'yellow', class: 'bg-yellow-400' },
  { name: 'Lime', value: 'lime', class: 'bg-lime-400' },
  { name: 'Green', value: 'green', class: 'bg-green-400' },
  { name: 'Emerald', value: 'emerald', class: 'bg-emerald-400' },
  { name: 'Teal', value: 'teal', class: 'bg-teal-400' },
  { name: 'Cyan', value: 'cyan', class: 'bg-cyan-400' },
  { name: 'Sky', value: 'sky', class: 'bg-sky-400' },
  { name: 'Blue', value: 'blue', class: 'bg-blue-400' },
  { name: 'Indigo', value: 'indigo', class: 'bg-indigo-400' },
  { name: 'Violet', value: 'violet', class: 'bg-violet-400' },
  { name: 'Purple', value: 'purple', class: 'bg-purple-400' },
  { name: 'Fuchsia', value: 'fuchsia', class: 'bg-fuchsia-400' },
  { name: 'Pink', value: 'pink', class: 'bg-pink-400' },
  { name: 'Rose', value: 'rose', class: 'bg-rose-400' },
] as const;

export type TagColorValue = (typeof TAG_COLORS)[number]['value'] | null;

/**
 * Get the Tailwind class for a tag color
 */
export function getTagColorClass(color: string | null | undefined): string {
  if (!color) return '';
  const colorDef = TAG_COLORS.find((c) => c.value === color);
  return colorDef?.class || '';
}

/**
 * Generate a consistent fallback color from tag name if no color is set
 */
export function getDefaultTagColor(tagName: string): string {
  let hash = 0;
  for (let i = 0; i < tagName.length; i++) {
    hash = tagName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash % TAG_COLORS.length);
  return TAG_COLORS[index].value;
}
