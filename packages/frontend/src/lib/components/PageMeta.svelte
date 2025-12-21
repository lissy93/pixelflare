<script lang="ts">
  /**
   * PageMeta Component
   * Renders reactive head metadata with i18n support
   */
  import { page } from '$app/stores';
  import { t, m } from '$lib/utils/language';
  import { PAGE_METADATA, DEFAULT_METADATA, BASE_TITLE_SUFFIX } from '$lib/config/page-metadata';
  import { getOgImageUrl, getAbsoluteOgImageUrl, type OgImageContext } from '$lib/utils/og-image';

  interface Props {
    /** Route key from page-metadata.ts config */
    route: string;
    /** Dynamic values for template replacement (e.g., {albumName}, {imageName}) */
    dynamic?: Record<string, string | number>;
    /** Context for OG image generation (for dynamic pages) */
    ogContext?: OgImageContext;
    /** Additional OG image properties */
    ogImageWidth?: number;
    ogImageHeight?: number;
    ogImageAlt?: string;
    ogImageType?: string;
    /** Article metadata (for album/image pages) */
    publishedTime?: string;
    modifiedTime?: string;
    /** Profile metadata (for profile pages) */
    profileUsername?: string;
    /** Author name for meta tag */
    authorName?: string;
    /** Author profile URL for article:author OG tag */
    authorUrl?: string;
    /** Tags for article:tag OG tags */
    tags?: string[];
    /** Locale for og:locale tag */
    locale?: string;
  }

  const {
    route,
    dynamic,
    ogContext,
    ogImageWidth,
    ogImageHeight,
    ogImageAlt,
    ogImageType,
    publishedTime,
    modifiedTime,
    profileUsername,
    authorName,
    authorUrl,
    tags,
    locale = 'en_US',
  }: Props = $props();

  // Get metadata config for this route (reactive)
  const metadata = $derived(PAGE_METADATA[route] || DEFAULT_METADATA);

  // Reactive translated title and description
  const title = $derived.by(() => {
    // Get base translation - access message function safely
    const titleKey = metadata.titleKey as keyof typeof m;
    const messageFn = m[titleKey];

    // Only translate if it's a function (valid message key)
    let translated = typeof messageFn === 'function' ? t(messageFn, dynamic) : metadata.titleKey;

    // Replace dynamic values if provided (for templates)
    if (dynamic) {
      for (const [key, value] of Object.entries(dynamic)) {
        translated = translated.replace(`{${key}}`, String(value));
      }
    }

    return translated;
  });

  const description = $derived.by(() => {
    const descKey = metadata.descriptionKey as keyof typeof m;
    const messageFn = m[descKey];

    // Only translate if it's a function (valid message key)
    let translated =
      typeof messageFn === 'function' ? t(messageFn, dynamic) : metadata.descriptionKey;

    // Replace dynamic values if provided
    if (dynamic) {
      for (const [key, value] of Object.entries(dynamic)) {
        translated = translated.replace(`{${key}}`, String(value));
      }
    }

    return translated;
  });

  // Full title with suffix
  const fullTitle = $derived(`${title} - ${BASE_TITLE_SUFFIX}`);

  // Canonical URL
  const canonicalUrl = $derived($page.url.href);

  // OG Image
  const ogImage = $derived.by(() => {
    if (metadata.ogImage === 'dynamic' && ogContext) {
      return getOgImageUrl(ogContext);
    }
    return metadata.ogImage || '/og-default.png';
  });

  // Absolute OG image URL (required by Open Graph spec)
  const absoluteOgImage = $derived.by(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pixflare.cc';
    return getAbsoluteOgImageUrl(ogImage, origin);
  });

  // OG Type
  const ogType = $derived(metadata.ogType || 'website');

  // Robots meta
  const robotsMeta = $derived(metadata.noindex ? 'noindex, nofollow' : 'index, follow');

  // Home page structured data (hardcoded for static content)
  const homeStructuredData = (() => {
    const scriptStart = '<' + 'script type="application/ld+json">';
    const scriptEnd = '</' + 'script>';
    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Pixelflare',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.9', ratingCount: '127' },
        description:
          'The never-expiring, high-res image hosting solution. On-the-fly resizing, custom domains, real-time stats, AI search, automated S3-sync, API-enabled CDN.',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Pixelflare',
        url: 'https://pixelflare.cc',
        logo: 'https://pixelflare.cc/logo.png',
        sameAs: ['https://github.com/lissy93/pixelflare'],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Pixelflare',
        url: 'https://pixelflare.cc',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://pixelflare.cc/search?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
    ];
    return schemas.map((schema) => scriptStart + JSON.stringify(schema) + scriptEnd).join('');
  })();
</script>

<svelte:head>
  <!-- Primary Meta Tags -->
  <title>{fullTitle}</title>
  <meta name="title" content={fullTitle} />
  <meta name="description" content={description} />
  {#if authorName}
    <meta name="author" content={authorName} />
  {/if}

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content={ogType} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:title" content={fullTitle} />
  <meta property="og:description" content={description} />
  <meta property="og:image" content={absoluteOgImage} />
  <meta property="og:site_name" content="Pixelflare" />
  <meta property="og:locale" content={locale} />
  {#if ogImageWidth}
    <meta property="og:image:width" content={String(ogImageWidth)} />
  {/if}
  {#if ogImageHeight}
    <meta property="og:image:height" content={String(ogImageHeight)} />
  {/if}
  {#if ogImageAlt}
    <meta property="og:image:alt" content={ogImageAlt} />
  {/if}
  {#if ogImageType}
    <meta property="og:image:type" content={ogImageType} />
  {/if}
  {#if publishedTime}
    <meta property="article:published_time" content={publishedTime} />
  {/if}
  {#if modifiedTime}
    <meta property="article:modified_time" content={modifiedTime} />
  {/if}
  {#if authorUrl}
    <meta property="article:author" content={authorUrl} />
  {/if}
  {#if tags && tags.length > 0}
    {#each tags as tag}
      <meta property="article:tag" content={tag} />
    {/each}
  {/if}
  {#if profileUsername}
    <meta property="profile:username" content={profileUsername} />
  {/if}

  <!-- Twitter -->
  <meta property="twitter:card" content="summary_large_image" />
  <meta property="twitter:url" content={canonicalUrl} />
  <meta property="twitter:title" content={fullTitle} />
  <meta property="twitter:description" content={description} />
  <meta property="twitter:image" content={absoluteOgImage} />

  <!-- Canonical URL -->
  <link rel="canonical" href={canonicalUrl} />

  <!-- Robots -->
  <meta name="robots" content={robotsMeta} />

  <!-- Schema.org Structured Data -->
  {#if route === 'home'}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html homeStructuredData}
  {/if}
</svelte:head>
