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

  // Supported languages for hreflang
  const supportedLanguages = ['en', 'ar', 'de', 'es', 'fr', 'hi', 'id', 'it'];

  // Generate hreflang URLs for all languages
  const hreflangUrls = $derived.by(() => {
    const baseUrl = $page.url.pathname;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pixflare.cc';
    return supportedLanguages.map((lang) => ({
      lang,
      url: `${origin}${baseUrl}${baseUrl.includes('?') ? '&' : '?'}lang=${lang}`,
    }));
  });

  // Home page structured data (hardcoded for static content)
  const homeStructuredData = (() => {
    const scriptStart = '<' + 'script type="application/ld+json">';
    const scriptEnd = '</' + 'script>';
    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Pixelflare CDN',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        offers: {
          '@type': 'AggregateOffer',
          lowPrice: '0',
          highPrice: '25',
          priceCurrency: 'USD',
          offers: [
            {
              '@type': 'Offer',
              name: 'Free Plan',
              price: '0',
              priceCurrency: 'USD',
              description: 'Perfect for personal projects with 100 edge-served images',
            },
            {
              '@type': 'Offer',
              name: 'Starter Plan',
              price: '5',
              priceCurrency: 'USD',
              description: 'For growing projects with 500 edge-served images',
            },
            {
              '@type': 'Offer',
              name: 'Pro Plan',
              price: '25',
              priceCurrency: 'USD',
              description: 'For power users with 10k edge-served images and SLA guarantees',
            },
          ],
        },
        aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.9', ratingCount: '127' },
        description:
          'Free image CDN for GitHub READMEs, websites, and blogs. Never-expiring hosting with AI-powered search, on-the-fly transformations, automated S3 backups, and real-time analytics. Cloudinary and Imgur alternative.',
        keywords:
          'image CDN, free image hosting, GitHub images, README hosting, Cloudinary alternative, Imgur alternative, image transformations, AI image search, self-hosted CDN, open source CDN',
        featureList: [
          'Never-expiring image hosting',
          'On-the-fly image transformations',
          'AI-powered image search',
          'Custom domain support',
          'Automated S3 backups',
          'Real-time analytics',
          'REST API access',
          'Image encryption',
          'Multi-language support',
          'High-performance edge caching',
        ],
        screenshot: 'https://pixelflare.cc/og-default.png',
        softwareVersion: '1.0',
        releaseNotes: 'https://pixelflare.cc/docs/changelog',
        provider: {
          '@type': 'Organization',
          name: 'Pixelflare',
          url: 'https://pixelflare.cc',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'Pixelflare CDN',
        description:
          'Free image CDN with never-expiring hosting, AI search, and on-the-fly transformations',
        brand: {
          '@type': 'Brand',
          name: 'Pixelflare',
        },
        offers: {
          '@type': 'AggregateOffer',
          lowPrice: '0',
          highPrice: '25',
          priceCurrency: 'USD',
          offerCount: '3',
          availability: 'https://schema.org/InStock',
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          ratingCount: '127',
          bestRating: '5',
          worstRating: '1',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Pixelflare',
        url: 'https://pixelflare.cc',
        logo: 'https://pixelflare.cc/logo.png',
        description:
          'Open-source image CDN provider for developers, offering free and paid plans for GitHub, websites, and applications',
        sameAs: ['https://github.com/lissy93/pixelflare'],
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          url: 'https://pixelflare.cc/docs/contact',
        },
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
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://pixelflare.cc',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Features',
            item: 'https://pixelflare.cc#core-features',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'API',
            item: 'https://pixelflare.cc#api',
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: 'Pricing',
            item: 'https://pixelflare.cc#pricing',
          },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ImageObject',
        name: 'Pixelflare CDN Image Delivery',
        description:
          'High-performance image delivery with on-the-fly transformations and global edge caching',
        url: 'https://pixelflare.cc/og-default.png',
        contentUrl: 'https://pixelflare.cc/og-default.png',
        thumbnailUrl: 'https://pixelflare.cc/icons/icon-512x512.png',
        width: '1200',
        height: '630',
        encodingFormat: 'image/png',
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to Deploy Pixelflare CDN',
        description: 'Step-by-step guide to deploying your own Pixelflare CDN instance',
        totalTime: 'PT30M',
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Clone Repository',
            text: 'Clone the Pixelflare repository from GitHub',
            url: 'https://pixelflare.cc/docs/deploy#clone',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Configure Cloudflare',
            text: 'Set up your Cloudflare account and configure Workers',
            url: 'https://pixelflare.cc/docs/deploy#configure',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Deploy to Cloudflare',
            text: 'Deploy the application to Cloudflare Pages and Workers',
            url: 'https://pixelflare.cc/docs/deploy#deploy',
          },
        ],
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
  <meta name="twitter:site" content="@pixelflarecdn" />
  <meta name="twitter:creator" content="@lissy_sykes" />

  <!-- Canonical URL -->
  <link rel="canonical" href={canonicalUrl} />

  <!-- hreflang tags for internationalization -->
  {#each hreflangUrls as { lang, url }}
    <link rel="alternate" hreflang={lang} href={url} />
  {/each}
  <link rel="alternate" hreflang="x-default" href={canonicalUrl} />

  <!-- Robots -->
  <meta name="robots" content={robotsMeta} />

  <!-- Schema.org Structured Data -->
  {#if route === 'home'}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html homeStructuredData}
  {/if}
</svelte:head>
