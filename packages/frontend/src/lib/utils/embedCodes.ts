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
  { value: 'bbcode', label: 'BBCode' },
];

export interface BuildUrlOptions {
  owner: string;
  album: string;
  filename: string;
  imageId: string;
  variant?: string | null;
  customDomain?: string | null;
  urlFormat?: 'full' | 'short';
  baseHost: string;
}

export function buildImageUrl(options: BuildUrlOptions): string {
  const {
    owner,
    album,
    filename,
    imageId,
    variant,
    customDomain,
    urlFormat = 'full',
    baseHost,
  } = options;

  const host = customDomain || baseHost;
  const protocol = host.startsWith('localhost') ? 'http://' : 'https://';

  if (urlFormat === 'short') {
    // Short format: /i/[image-id]/[variant] or /[image-id]/[variant] (custom domain)
    const pathParts = customDomain ? [imageId] : ['i', imageId];
    if (variant) pathParts.push(variant);
    const path = `/${pathParts.join('/')}`;
    return `${protocol}${host}${path}`;
  }

  // Full format: /[owner]/[album]/[filename]/[variant] or /[album]/[filename]/[variant] (custom domain)
  const pathParts = customDomain ? [album, filename] : [owner, album, filename];
  if (variant) pathParts.push(variant);
  const path = `/${pathParts.join('/')}`;
  return `${protocol}${host}${path}`;
}

export function formatEmbedCode(url: string, format: string, alt?: string): string {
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
