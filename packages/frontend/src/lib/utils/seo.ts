/**
 * SEO utilities
 */

export interface PageMeta {
  title: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
  ogType?: 'website' | 'article';
  canonical?: string;
  noindex?: boolean;
}

export function buildPageMeta(meta: PageMeta) {
  const baseTitle = 'PixelFlare CDN';
  const title = meta.title ? `${meta.title} | ${baseTitle}` : baseTitle;

  return {
    title,
    description: meta.description || 'Self-hosted image CDN on Cloudflare',
    keywords: meta.keywords?.join(', '),
    ogTitle: title,
    ogDescription: meta.description,
    ogImage: meta.ogImage,
    ogType: meta.ogType || 'website',
    canonical: meta.canonical,
    robots: meta.noindex ? 'noindex, nofollow' : 'index, follow',
  };
}
