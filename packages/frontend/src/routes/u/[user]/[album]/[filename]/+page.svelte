<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { ChevronLeft, ChevronRight, Folder } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import ProgressiveImage from '$lib/components/ui/ProgressiveImage.svelte';
  import EncryptedImagePlaceholder from '$lib/components/ui/EncryptedImagePlaceholder.svelte';
  import KeyboardShortcutsLegend from '$lib/components/ui/KeyboardShortcutsLegend.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import ImageActionBar from '$lib/components/public-profile/ImageActionBar.svelte';
  import ImageDetailsPanel from '$lib/components/public-profile/ImageDetailsPanel.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import {
    createImageObjectSchema,
    createBreadcrumbSchema,
    injectStructuredData,
  } from '$lib/utils/structured-data';
  import { handleError } from '$lib/utils/errors';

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

  const currentUrl = $derived.by(() => {
    if (typeof window !== 'undefined') {
      return window.location.href;
    }
    return `https://pixflare.cc/u/${owner}/${album.album}/${image.filename}`;
  });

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
    const imageSchema = createImageObjectSchema({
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
      creatorUrl: `${window.location.origin}/u/${owner}`,
      tags: image.tags && image.tags.length > 0 ? image.tags : undefined,
    });

    const breadcrumbSchema = createBreadcrumbSchema([
      { name: 'Home', url: `${window.location.origin}/` },
      { name: displayName, url: `${window.location.origin}/u/${owner}` },
      { name: album.title, url: `${window.location.origin}/u/${owner}/${album.album}` },
      { name: image.filename, url: currentUrl },
    ]);

    injectStructuredData(imageSchema);
    injectStructuredData(breadcrumbSchema);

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
    return () => window.removeEventListener('keydown', handleKeyDown);
  });
</script>

<PageMeta
  route="public-image"
  dynamic={{
    filename: image.filename,
    albumTitle: album.title,
    displayName,
  }}
  ogContext={{
    imageUrl: image.urls.variants['og-image'] || image.urls.variants.w1024 || imageUrl,
  }}
/>

<div class="space-y-6">
  <!-- Breadcrumb Navigation -->
  <Breadcrumb
    items={[
      { label: displayName, href: `/u/${owner}` },
      { label: album.title, href: `/u/${owner}/${album.album}` },
      { label: image.filename },
    ]}
  />

  <!-- Image Viewer with Navigation -->
  <div class="relative bg-base-200 rounded-xl overflow-hidden shadow-xl">
    <div class="flex items-center justify-center relative p-4" style="height: 85vh;">
      <!-- Previous Button -->
      {#if prevImage}
        <button
          class="absolute left-4 z-20 btn btn-circle btn-lg bg-base-100/80 backdrop-blur-md border-base-300 hover:bg-base-100 transition-all"
          onclick={goToPrev}
          aria-label="Previous image"
        >
          <ChevronLeft class="w-6 h-6" />
        </button>
      {/if}

      <!-- Image with Action Bar Overlay -->
      <div
        class="relative flex items-center justify-center"
        style="max-width: calc(100% - 2rem); max-height: calc(100% - 2rem);"
      >
        {#if image.status.is_encrypted}
          <div class="rounded-lg" style="width: 100%; max-width: 800px; aspect-ratio: 16/9;">
            <EncryptedImagePlaceholder size="lg" />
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

        <ImageActionBar {imageUrl} filename={image.filename} onEmbedClick={scrollToEmbed} />
      </div>

      <!-- Next Button -->
      {#if nextImage}
        <button
          class="absolute right-4 z-20 btn btn-circle btn-lg bg-base-100/80 backdrop-blur-md border-base-300 hover:bg-base-100 transition-all"
          onclick={goToNext}
          aria-label="Next image"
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

  <!-- Back to Album -->
  <div class="flex justify-center">
    {#if album.permission === 'private'}
      <a href="/u/{owner}" class="btn btn-ghost gap-2">
        <Folder class="w-4 h-4" />
        Back to Profile
      </a>
    {:else if album.count && album.count > 1}
      <a href="/u/{owner}/{album.album}" class="btn btn-ghost gap-2">
        <Folder class="w-4 h-4" />
        View full album ({album.count})
      </a>
    {:else}
      <a href="/u/{owner}/{album.album}" class="btn btn-ghost gap-2">
        <Folder class="w-4 h-4" />
        Back to Album
      </a>
    {/if}
  </div>

  <!-- Keyboard Shortcuts -->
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
