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
  }

  const { route, dynamic, ogContext }: Props = $props();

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
  const ogType = metadata.ogType || 'website';

  // Robots meta
  const robotsMeta = metadata.noindex ? 'noindex, nofollow' : 'index, follow';
</script>

<svelte:head>
  <!-- Primary Meta Tags -->
  <title>{fullTitle}</title>
  <meta name="title" content={fullTitle} />
  <meta name="description" content={description} />

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content={ogType} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:title" content={fullTitle} />
  <meta property="og:description" content={description} />
  <meta property="og:image" content={absoluteOgImage} />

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
</svelte:head>
