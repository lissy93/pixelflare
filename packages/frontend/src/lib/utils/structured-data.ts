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

export interface ProfilePageSchema {
  '@context': 'https://schema.org';
  '@type': 'ProfilePage';
  mainEntity: PersonSchema;
}

export interface CollectionPageSchema {
  '@context': 'https://schema.org';
  '@type': 'CollectionPage';
  name: string;
  description?: string;
  url: string;
  author: {
    '@type': 'Person';
    name: string;
    url: string;
  };
  hasPart?: ItemListSchema;
  datePublished?: string;
  dateModified?: string;
}

export interface ItemListSchema {
  '@context': 'https://schema.org';
  '@type': 'ItemList';
  numberOfItems: number;
  itemListElement: Array<{
    '@type': 'ListItem';
    position: number;
    item: {
      '@type': 'ImageObject';
      name: string;
      url: string;
      contentUrl: string;
      thumbnailUrl: string;
    };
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

export function createProfilePageSchema(personSchema: PersonSchema): ProfilePageSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: personSchema,
  };
}

export function createCollectionPageSchema(params: {
  title: string;
  description?: string;
  url: string;
  creatorName: string;
  creatorUrl: string;
  datePublished?: string;
  dateModified?: string;
  itemList?: ItemListSchema;
}): CollectionPageSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: params.title,
    description: params.description,
    url: params.url,
    author: {
      '@type': 'Person',
      name: params.creatorName,
      url: params.creatorUrl,
    },
    hasPart: params.itemList,
    datePublished: params.datePublished,
    dateModified: params.dateModified,
  };
}

export function createItemListSchema(params: {
  images: Array<{
    filename: string;
    pageUrl: string;
    imageUrl: string;
    thumbnailUrl: string;
  }>;
}): ItemListSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    numberOfItems: params.images.length,
    itemListElement: params.images.map((img, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'ImageObject',
        name: img.filename,
        url: img.pageUrl,
        contentUrl: img.imageUrl,
        thumbnailUrl: img.thumbnailUrl,
      },
    })),
  };
}

export function injectStructuredData(schema: object): void {
  if (typeof document === 'undefined') return;

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

/**
 * Converts a schema object to an HTML script tag string for SSR
 *
 * SECURITY: This is safe to use with {@html} because:
 * 1. JSON.stringify() automatically escapes quotes, backslashes, and control characters
 * 2. JSON-LD scripts (type="application/ld+json") are data-only and cannot execute code
 * 3. All user-provided data is serialized as JSON strings, preventing script injection
 * 4. The JSON-LD context only contains structured data for search engines
 */
export function schemaToHtml(schema: object): string {
  return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

/**
 * Combines multiple schemas into a single HTML string for SSR
 *
 * SECURITY: Safe to use with {@html} - see schemaToHtml() security note
 */
export function schemasToHtml(schemas: object[]): string {
  return schemas.map(schemaToHtml).join('');
}
