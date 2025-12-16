/**
 * Structured Data (Schema.org) Utilities
 * Generates JSON-LD structured data for SEO
 */

export interface PersonSchema {
  '@context': 'https://schema.org';
  '@type': 'Person';
  name: string;
  alternateName?: string;
  url: string;
  image?: string;
  description?: string;
  sameAs?: string[];
}

export interface ImageObjectSchema {
  '@context': 'https://schema.org';
  '@type': 'ImageObject';
  name: string;
  url: string;
  contentUrl: string;
  thumbnailUrl: string;
  description?: string;
  width?: number;
  height?: number;
  encodingFormat?: string;
  uploadDate: string;
  license?: string;
  creator: {
    '@type': 'Person';
    name: string;
    url: string;
  };
  keywords?: string[];
}

export interface ImageGallerySchema {
  '@context': 'https://schema.org';
  '@type': 'ImageGallery';
  name: string;
  description?: string;
  url: string;
  author: {
    '@type': 'Person';
    name: string;
    url: string;
  };
  numberOfItems: number;
  datePublished?: string;
}

export interface BreadcrumbListSchema {
  '@context': 'https://schema.org';
  '@type': 'BreadcrumbList';
  itemListElement: Array<{
    '@type': 'ListItem';
    position: number;
    name: string;
    item: string;
  }>;
}

export function createPersonSchema(params: {
  name: string;
  username: string;
  url: string;
  imageUrl?: string;
  bio?: string;
  website?: string;
  githubUrl?: string;
}): PersonSchema {
  const sameAs: string[] = [];
  if (params.website) sameAs.push(params.website);
  if (params.githubUrl) sameAs.push(params.githubUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: params.name,
    alternateName: `@${params.username}`,
    url: params.url,
    image: params.imageUrl,
    description: params.bio,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
  };
}

export function createImageObjectSchema(params: {
  filename: string;
  pageUrl: string;
  imageUrl: string;
  thumbnailUrl: string;
  alt?: string;
  width?: number;
  height?: number;
  contentType?: string;
  uploadDate: string;
  license?: string;
  creatorName: string;
  creatorUrl: string;
  tags?: string[];
}): ImageObjectSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageObject',
    name: params.filename,
    url: params.pageUrl,
    contentUrl: params.imageUrl,
    thumbnailUrl: params.thumbnailUrl,
    description: params.alt,
    width: params.width,
    height: params.height,
    encodingFormat: params.contentType,
    uploadDate: params.uploadDate,
    license: params.license,
    creator: {
      '@type': 'Person',
      name: params.creatorName,
      url: params.creatorUrl,
    },
    keywords: params.tags,
  };
}

export function createImageGallerySchema(params: {
  title: string;
  description?: string;
  url: string;
  creatorName: string;
  creatorUrl: string;
  imageCount: number;
  datePublished?: string;
}): ImageGallerySchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: params.title,
    description: params.description,
    url: params.url,
    author: {
      '@type': 'Person',
      name: params.creatorName,
      url: params.creatorUrl,
    },
    numberOfItems: params.imageCount,
    datePublished: params.datePublished,
  };
}

export function createBreadcrumbSchema(
  items: Array<{ name: string; url: string }>
): BreadcrumbListSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function injectStructuredData(schema: Record<string, any>): void {
  if (typeof document === 'undefined') return;

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}
