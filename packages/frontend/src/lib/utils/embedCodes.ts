/**
 * Shared embed code formatting utilities
 */

import type { VariantPreset } from '@pixflare/config';

// Variants used for responsive images (in order: mobile, tablet, desktop)
const RESPONSIVE_VARIANTS: VariantPreset[] = ['w1024', 'w1536', 'w2048'];

// Default variants for specific use cases
const DEFAULT_DISPLAY_VARIANT: VariantPreset = 'w1024';
const THUMBNAIL_VARIANT: VariantPreset = 'w512';

export interface EmbedFormat {
  value: string;
  label: string;
  description: string;
  alwaysEnabled?: boolean;
  multiline?: boolean;
}

export const EMBED_FORMATS: EmbedFormat[] = [
  {
    value: 'url',
    label: 'Direct URL',
    description: 'Plain image URL',
    alwaysEnabled: true,
  },
  {
    value: 'markdown',
    label: 'Markdown',
    description: 'Standard Markdown syntax',
    alwaysEnabled: true,
  },
  {
    value: 'html',
    label: 'HTML',
    description: 'Basic <img> tag',
    alwaysEnabled: true,
  },
  {
    value: 'bbcode',
    label: 'BBCode',
    description: 'Forum-style [img] tags',
  },
  {
    value: 'responsive-html',
    label: 'Responsive HTML',
    description: '<picture> with srcset for different screen sizes',
    multiline: true,
  },
  {
    value: 'html-figure',
    label: 'HTML <figure>',
    description: 'Semantic HTML with caption',
    multiline: true,
  },
  {
    value: 'markdown-ref',
    label: 'Markdown (Reference)',
    description: 'Reference-style Markdown links',
    multiline: true,
  },
  {
    value: 'rst',
    label: 'reStructuredText',
    description: 'Sphinx/ReadTheDocs documentation',
    multiline: true,
  },
  {
    value: 'asciidoc',
    label: 'AsciiDoc',
    description: 'AsciiDoc documentation format',
  },
  {
    value: 'latex',
    label: 'LaTeX',
    description: 'LaTeX document images',
    multiline: true,
  },
  {
    value: 'jsx',
    label: 'JSX / React',
    description: 'React component syntax',
  },
  {
    value: 'nextjs',
    label: 'Next.js <Image>',
    description: 'Next.js optimized Image component',
    multiline: true,
  },
  {
    value: 'hugo',
    label: 'Hugo Shortcode',
    description: 'Hugo static site generator',
  },
  {
    value: 'jekyll',
    label: 'Jekyll (Liquid)',
    description: 'Jekyll templating syntax',
    multiline: true,
  },
  {
    value: 'amp',
    label: 'AMP',
    description: 'Accelerated Mobile Pages',
  },
  {
    value: 'confluence',
    label: 'Confluence',
    description: 'Atlassian Confluence wiki',
  },
  {
    value: 'mediawiki',
    label: 'MediaWiki',
    description: 'Wikipedia-style wikis',
  },
  {
    value: 'markdown-linked',
    label: 'Linked Markdown',
    description: 'Clickable thumbnail to full image',
  },
];

export interface CustomTransformParams {
  w?: number;
  h?: number;
  fit?: string;
  q?: number;
  f?: string;
  g?: string;
  trim?: string;
  blur?: number;
  sharpen?: number;
  br?: number;
  co?: number;
  sat?: number;
  gam?: number;
  r?: string;
  flip?: string;
  bg?: string;
  meta?: string;
  segment?: string;
}

export interface BuildUrlOptions {
  owner: string;
  album: string;
  filename: string;
  imageId: string;
  variant?: string | null;
  customDomain?: string | null;
  urlFormat?: 'full' | 'short';
  baseHost: string;
  customParams?: CustomTransformParams;
}

function buildQueryString(params: CustomTransformParams): string {
  const searchParams = new URLSearchParams();

  if (params.w !== undefined) searchParams.set('w', params.w.toString());
  if (params.h !== undefined) searchParams.set('h', params.h.toString());
  if (params.fit) searchParams.set('fit', params.fit);
  if (params.q !== undefined) searchParams.set('q', params.q.toString());
  if (params.f) searchParams.set('f', params.f);
  if (params.g) searchParams.set('g', params.g);
  if (params.trim) searchParams.set('trim', params.trim);
  if (params.blur !== undefined) searchParams.set('blur', params.blur.toString());
  if (params.sharpen !== undefined) searchParams.set('sharpen', params.sharpen.toString());
  if (params.br !== undefined) searchParams.set('br', params.br.toString());
  if (params.co !== undefined) searchParams.set('co', params.co.toString());
  if (params.sat !== undefined) searchParams.set('sat', params.sat.toString());
  if (params.gam !== undefined) searchParams.set('gam', params.gam.toString());
  if (params.r) searchParams.set('r', params.r);
  if (params.flip) searchParams.set('flip', params.flip);
  if (params.bg) searchParams.set('bg', params.bg);
  if (params.meta) searchParams.set('meta', params.meta);
  if (params.segment) searchParams.set('segment', params.segment);

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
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
    customParams,
  } = options;

  const host = customDomain || baseHost;
  const protocol = host.startsWith('localhost') ? 'http://' : 'https://';

  let path: string;

  if (urlFormat === 'short') {
    const pathParts = customDomain ? [imageId] : ['i', imageId];
    if (variant) pathParts.push(variant);
    path = `/${pathParts.join('/')}`;
  } else {
    const pathParts = customDomain ? [album, filename] : [owner, album, filename];
    if (variant && variant !== 'custom') pathParts.push(variant);
    path = `/${pathParts.join('/')}`;
  }

  const queryString = customParams ? buildQueryString(customParams) : '';
  return `${protocol}${host}${path}${queryString}`;
}

interface FormatEmbedCodeOptions {
  url: string;
  format: string;
  alt?: string;
  width?: number;
  height?: number;
  urlBuilder?: (variant: string) => string;
}

export function formatEmbedCode(
  options: FormatEmbedCodeOptions | string,
  format?: string,
  alt?: string
): string {
  // Support legacy signature: formatEmbedCode(url, format, alt)
  if (typeof options === 'string') {
    options = { url: options, format: format!, alt };
  }

  const {
    url,
    format: fmt,
    alt: altText = 'Image',
    width = 1024,
    height = 640,
    urlBuilder,
  } = options;

  // Helper to build URL with variant
  const buildVariantUrl = (variant: string) => urlBuilder?.(variant) || url;
  const baseUrl = url.replace(/\/w\d+$/, ''); // Remove variant from URL for multi-variant formats

  switch (fmt) {
    case 'markdown':
      return `![${altText}](${url})`;

    case 'html':
      return `<img src="${url}" alt="${altText}" />`;

    case 'bbcode':
      return `[img]${url}[/img]`;

    case 'responsive-html': {
      const srcset = RESPONSIVE_VARIANTS.map(
        (variant) => `${buildVariantUrl(variant)} ${variant.replace('w', '')}w`
      ).join(', ');
      return `<picture>
  <source srcset="${srcset}" sizes="(max-width: 768px) 100vw, 1024px">
  <img src="${buildVariantUrl(RESPONSIVE_VARIANTS[0])}" alt="${altText}" loading="lazy" decoding="async">
</picture>`;
    }

    case 'html-figure':
      return `<figure>
  <img src="${buildVariantUrl(DEFAULT_DISPLAY_VARIANT)}" alt="${altText}">
  <figcaption>${altText}</figcaption>
</figure>`;

    case 'markdown-ref':
      return `![${altText}][img1]\n\n[img1]: ${url} "${altText}"`;

    case 'rst':
      return `.. image:: ${url}\n   :alt: ${altText}\n   :width: 512px`;

    case 'asciidoc':
      return `image::${url}[${altText}, width=512]`;

    case 'latex':
      return `\\usepackage{graphicx}\n\\includegraphics[width=0.6\\linewidth]{${url}}`;

    case 'jsx':
      return `<img src="${url}" alt="${altText}" loading="lazy" />`;

    case 'nextjs':
      return `import Image from "next/image";\n<Image src="${url}" alt="${altText}" width={${width}} height={${height}} />`;

    case 'hugo':
      return `{{< figure src="${url}" alt="${altText}" caption="${altText}" >}}`;

    case 'jekyll':
      return `{% assign img = "${url}" %}\n<img src="{{ img }}" alt="${altText}">`;

    case 'amp':
      return `<amp-img src="${url}" width="${width}" height="${height}" layout="responsive" alt="${altText}"></amp-img>`;

    case 'confluence':
      return `!${url}|alt=${altText}!`;

    case 'mediawiki':
      return `[[File:${url}|alt=${altText}|thumb]]`;

    case 'markdown-linked':
      return `[![${altText}](${buildVariantUrl(THUMBNAIL_VARIANT)})](${baseUrl})`;

    case 'url':
    default:
      return url;
  }
}
