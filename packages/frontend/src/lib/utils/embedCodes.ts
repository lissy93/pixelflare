/**
 * Shared embed code formatting utilities
 */

export interface EmbedFormat {
  value: string;
  label: string;
}

export const EMBED_FORMATS: EmbedFormat[] = [
  { value: 'url', label: 'Direct URL' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'html', label: 'HTML' },
  { value: 'bbcode', label: 'BBCode' }
];

export function formatEmbedCode(
  url: string,
  format: string,
  alt?: string
): string {
  const altText = alt || 'Image';

  switch (format) {
    case 'markdown':
      return `![${altText}](${url})`;
    case 'html':
      return `<img src="${url}" alt="${altText}" />`;
    case 'bbcode':
      return `[img]${url}[/img]`;
    case 'url':
    default:
      return url;
  }
}
