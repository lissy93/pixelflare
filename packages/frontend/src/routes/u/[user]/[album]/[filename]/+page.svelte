<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { ChevronLeft, ChevronRight, ChevronDown, Key, Telescope } from 'lucide-svelte';
  import { slide, fade } from 'svelte/transition';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import ProgressiveImage from '$lib/components/ui/ProgressiveImage.svelte';
  import EncryptedImagePlaceholder from '$lib/components/public-profile/EncryptedImagePlaceholder.svelte';
  import EncryptedImageAccessForm from '$lib/components/public-profile/EncryptedImageAccessForm.svelte';
  import DecryptionAnimation from '$lib/components/image-viewer/DecryptionAnimation.svelte';
  import KeyboardShortcutsLegend from '$lib/components/public-profile/KeyboardShortcutsLegend.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import ImageActionBar from '$lib/components/public-profile/ImageActionBar.svelte';
  import ImageDetailsPanel from '$lib/components/public-profile/ImageDetailsPanel.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import ShareSection from '$lib/components/public-profile/ShareSection.svelte';
  import MoreByAuthor from '$lib/components/public-profile/MoreByAuthor.svelte';
  import AboutPixelflareSection from '$lib/components/public-profile/AboutPixelflareSection.svelte';
  import { t, m } from '$lib/utils/language';
  import {
    createImageObjectSchema,
    createBreadcrumbSchema,
    schemasToHtml,
  } from '$lib/utils/structured-data';
  import { handleError } from '$lib/utils/errors';
  import { authStore } from '$lib/stores/auth.svelte';

  const { data } = $props();

  const image = $derived(data.image);
  const album = $derived(data.album);
  const profile = $derived(data.profile);
  const owner = $derived(data.owner);
  const prevImage = $derived(data.prevImage);
  const nextImage = $derived(data.nextImage);

  const displayName = $derived.by(() => {
    return profile.name || profile.owner;
  });

  const imageUrl = $derived.by(() => {
    return image.urls.default;
  });

  const displayImageUrl = $derived.by(() => {
    return image.urls.variants.w1024 || image.urls.default;
  });

  const thumbnailUrl = $derived.by(() => {
    return image.urls.variants.w256 || image.urls.default;
  });

  const currentUrl = $derived($page.url.href);

  const imageSchema = $derived(
    createImageObjectSchema({
      filename: image.filename,
      pageUrl: currentUrl,
      imageUrl: imageUrl,
      thumbnailUrl: image.urls.variants.w256 || image.urls.default,
      alt: image.alt || undefined,
      width: image.info.width || undefined,
      height: image.info.height || undefined,
      contentType: image.info.content_type || undefined,
      uploadDate: image.created_at,
      license: image.license && image.license !== 'none' ? image.license : undefined,
      creatorName: displayName,
      creatorUrl: `${$page.url.origin}/u/${owner}`,
      tags: image.tags && image.tags.length > 0 ? image.tags : undefined,
    })
  );

  const breadcrumbSchema = $derived(
    createBreadcrumbSchema([
      { name: 'Home', url: $page.url.origin },
      { name: displayName, url: `${$page.url.origin}/u/${owner}` },
      { name: album.title, url: `${$page.url.origin}/u/${owner}/${album.album}` },
      { name: image.filename, url: currentUrl },
    ])
  );

  // Safe to use @html here: JSON.stringify() escapes all dangerous characters
  // JSON-LD context cannot execute scripts, only contains structured data
  const structuredDataHtml = $derived(schemasToHtml([imageSchema, breadcrumbSchema]));

  let accessCodeToken = $state<string | null>(null);
  let isDecrypting = $state(false);
  let showAccessForm = $state(false);
  let decryptionFailed = $state(false);
  let showManageButton = $state(false);
  let showMoreExpanded = $state(false);

  const DECRYPTION_ANIMATION_DURATION_MS = 2000;

  const manageImageUrl = $derived(`/app/albums/${album.album}/${image.filename}`);

  const encryptedImageUrl = $derived.by(() => {
    if (!image.status.is_encrypted || !accessCodeToken) return null;
    const url = new URL(displayImageUrl);
    url.searchParams.set('t', accessCodeToken);
    return url.toString();
  });

  async function handleAccessGranted(token: string) {
    decryptionFailed = false;
    isDecrypting = true;
    await new Promise((resolve) => setTimeout(resolve, DECRYPTION_ANIMATION_DURATION_MS));
    accessCodeToken = token;
    isDecrypting = false;
  }

  function handleDecryptionFailed() {
    decryptionFailed = true;
    accessCodeToken = null;
    showAccessForm = true;
  }

  function scrollToEmbed() {
    setTimeout(() => {
      document
        .getElementById('embed-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  }

  function goToPrev() {
    if (prevImage) {
      goto(`/u/${owner}/${album.album}/${prevImage.filename}`);
    }
  }

  function goToNext() {
    if (nextImage) {
      goto(`/u/${owner}/${album.album}/${nextImage.filename}`);
    }
  }

  async function downloadImage() {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = image.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      handleError(err, { operation: 'download image', component: 'ImageViewer' });
    }
  }

  async function copyImage() {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    } catch (err) {
      handleError(err, { operation: 'copy image', component: 'ImageViewer' });
    }
  }

  function copyImageUrl() {
    navigator.clipboard.writeText(imageUrl).catch((err) => {
      handleError(err, { operation: 'copy image URL', component: 'ImageViewer' });
    });
  }

  onMount(() => {
    // Preload next and previous images for faster navigation
    const preloadImages: string[] = [];
    if (prevImage) {
      const prevUrl = prevImage.urls?.variants?.w1024 || prevImage.urls?.default;
      if (prevUrl) preloadImages.push(prevUrl);
    }
    if (nextImage) {
      const nextUrl = nextImage.urls?.variants?.w1024 || nextImage.urls?.default;
      if (nextUrl) preloadImages.push(nextUrl);
    }

    preloadImages.forEach((url) => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = url;
      link.as = 'image';
      document.head.appendChild(link);
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'l':
        case 'arrowright':
          e.preventDefault();
          goToNext();
          break;
        case 'h':
        case 'arrowleft':
          e.preventDefault();
          goToPrev();
          break;
        case 'd':
          e.preventDefault();
          downloadImage();
          break;
        case 'e':
          e.preventDefault();
          scrollToEmbed();
          break;
        case 'c':
          e.preventDefault();
          copyImage();
          break;
        case 'u':
          e.preventDefault();
          copyImageUrl();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Check ownership after page loads (non-blocking)
    requestAnimationFrame(async () => {
      try {
        if (!authStore.isAuthenticated) {
          await authStore.check();
        }
        if (authStore.isAuthenticated && authStore.userInfo?.owner === owner) {
          showManageButton = true;
        }
      } catch (err) {
        handleError(err, { operation: 'check image ownership', component: 'PublicImageView' });
      }
    });

    return () => window.removeEventListener('keydown', handleKeyDown);
  });
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html structuredDataHtml}
</svelte:head>

<PageMeta
  route="public-image"
  dynamic={{
    filename: image.filename,
    albumTitle: album.title,
    displayName,
    alt: image.alt || '',
    width: image.info.width || 0,
    height: image.info.height || 0,
  }}
  ogContext={{
    imageUrl: image.urls.variants['og-image'] || image.urls.variants.w1024 || imageUrl,
  }}
  ogImageWidth={image.info.width || undefined}
  ogImageHeight={image.info.height || undefined}
  ogImageAlt={image.alt || image.filename}
  ogImageType={image.info.content_type || undefined}
  publishedTime={image.created_at}
  modifiedTime={image.updated_at}
  authorName={displayName}
  authorUrl={`${$page.url.origin}/u/${owner}`}
  tags={image.tags && image.tags.length > 0 ? image.tags : undefined}
/>

<div class="space-y-6">
  <!-- Breadcrumb Navigation -->
  <div class="flex items-center justify-between mt-4 gap-4 min-h-6">
    <Breadcrumb
      items={[
        { label: displayName, href: `/u/${owner}` },
        {
          label: album.title,
          ...(album.permission !== 'private' && { href: `/u/${owner}/${album.album}` }),
        },
        { label: image.filename },
      ]}
    />

    {#if showManageButton}
      <a
        href={manageImageUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-xs btn-soft gap-2"
        transition:fade={{ duration: 200 }}
        title={t(m.public_manageDashboard)}
      >
        <Telescope class="w-4 h-4" />
        Manage image
      </a>
    {/if}
  </div>

  <!-- Image Viewer with Navigation -->
  <div class="relative bg-base-200 rounded-xl overflow-hidden shadow-xl">
    <div class="flex items-center justify-center relative p-4 max-h-[80vh] h-auto lg:h-[80vh]">
      <!-- Previous Button -->
      {#if prevImage}
        <button
          class="absolute left-4 z-20 btn btn-circle btn-lg bg-base-100/80 backdrop-blur-md border-base-300 hover:bg-base-100 transition-all"
          onclick={goToPrev}
          aria-label={t(m.images_previousImage)}
        >
          <ChevronLeft class="w-6 h-6" />
        </button>
      {/if}

      <!-- Image with Action Bar Overlay -->
      <div
        class="relative flex items-center justify-center w-full h-full"
        style="max-width: calc(100% - 2rem); max-height: calc(100% - 2rem);"
      >
        {#if image.status.is_encrypted}
          <div class="flex flex-col items-center justify-center gap-6 w-full max-w-2xl">
            {#if isDecrypting}
              <DecryptionAnimation />
            {:else if encryptedImageUrl && accessCodeToken}
              <img
                src={encryptedImageUrl}
                alt={image.alt || image.filename}
                class="object-contain rounded-lg"
                style="max-width: 100%; max-height: 70vh; width: auto; height: auto;"
                onerror={handleDecryptionFailed}
              />
            {:else}
              <EncryptedImagePlaceholder imageView={true} size="lg" />
            {/if}

            {#if !accessCodeToken && !isDecrypting}
              {#if !showAccessForm}
                <button class="btn btn-primary gap-2" onclick={() => (showAccessForm = true)}>
                  <Key class="w-4 h-4" />
                  Decrypt
                </button>
              {:else}
                <div transition:slide={{ duration: 300 }} class="max-w-md">
                  <EncryptedImageAccessForm onAccessGranted={handleAccessGranted} />
                  {#if decryptionFailed}
                    <div
                      class="alert alert-error mt-4 w-full max-w-md"
                      transition:slide={{ duration: 300 }}
                    >
                      <span class="text-sm"
                        >{t(m.public_decryptionFailed)}</span
                      >
                    </div>
                  {/if}
                </div>
              {/if}
            {/if}
          </div>
        {:else}
          <ProgressiveImage
            src={displayImageUrl}
            fullResSrc={imageUrl}
            alt={image.alt || image.filename}
            thumbnailSrc={thumbnailUrl}
            width={image.info.width || undefined}
            height={image.info.height || undefined}
            loading="eager"
            class="object-contain rounded-lg"
            style="max-width: 100%; max-height: 100%; width: auto; height: auto;"
          />
        {/if}

        {#if !image.status.is_encrypted || (encryptedImageUrl && accessCodeToken)}
          <ImageActionBar {imageUrl} filename={image.filename} onEmbedClick={scrollToEmbed} />
        {/if}
      </div>

      <!-- Next Button -->
      {#if nextImage}
        <button
          class="absolute right-4 z-20 btn btn-circle btn-lg bg-base-100/80 backdrop-blur-md border-base-300 hover:bg-base-100 transition-all"
          onclick={goToNext}
          aria-label={t(m.images_nextImage)}
        >
          <ChevronRight class="w-6 h-6" />
        </button>
      {/if}
    </div>
  </div>

  <!-- Bottom Section: Embed & Details -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <!-- Embed Section -->
    <div id="embed-section">
      <EmbedCodesSection {image} simpleView={true} />
    </div>

    <!-- Image Details -->
    <ImageDetailsPanel {image} />
  </div>

  <!-- Show More Toggle -->
  <div class="flex justify-center">
    <button
      onclick={() => (showMoreExpanded = !showMoreExpanded)}
      class="btn btn-ghost btn-sm gap-2 text-base-content/70 hover:text-base-content"
    >
      <span>{showMoreExpanded ? 'Show less' : 'Show more'}</span>
      <ChevronDown
        class="w-4 h-4 transition-transform duration-300"
        style="transform: rotate({showMoreExpanded ? 180 : 0}deg)"
      />
    </button>
  </div>

  <!-- Collapsible: Keyboard Shortcuts, Share & About -->
  {#if showMoreExpanded}
    <div transition:slide={{ duration: 300 }} class="space-y-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Keyboard Shortcuts -->
        <div>
          <KeyboardShortcutsLegend
            shortcuts={[
              { keys: ['←', 'h'], description: 'Previous image' },
              { keys: ['→', 'l'], description: 'Next image' },
              { keys: ['d'], description: 'Download image' },
              { keys: ['e'], description: 'View embed code' },
              { keys: ['c'], description: 'Copy image' },
              { keys: ['u'], description: 'Copy direct URL' },
            ]}
          />
        </div>

        <!-- Right Column: Share & About -->
        <div class="space-y-4">
          <MoreByAuthor
            {owner}
            {displayName}
            albumSlug={album.album}
            albumPermission={album.permission}
            albumCount={album.count}
          />
          <ShareSection {imageUrl} imageFilename={image.filename} />
        </div>
      </div>

      <AboutPixelflareSection />
    </div>
  {/if}
</div>
