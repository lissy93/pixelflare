<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { fade, fly, crossfade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { Album, Cat, ChevronLeft, ChevronRight, Link, Lock } from 'lucide-svelte';

  import NotFound from '$lib/components/ui/NotFound.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import ImageDetailsSection from '$lib/components/image-details/ImageDetailsSection.svelte';
  import ImageStatsSection from '$lib/components/image-details/ImageStatsSection.svelte';
  import ExifViewer from '$lib/components/image-details/ExifViewer.svelte';
  import ImageViewerSkeleton from '$lib/components/image-viewer/ImageViewerSkeleton.svelte';
  import ImageActionToolbar from '$lib/components/image-viewer/ImageActionToolbar.svelte';
  import ImageContainer from '$lib/components/image-viewer/ImageContainer.svelte';
  import ExpirationSection from '$lib/components/image-details/ExpirationSection.svelte';
  import VariantsList from '$lib/components/image-details/VariantsList.svelte';
  import EncryptionSection from '$lib/components/image-details/EncryptionSection.svelte';

  import {
    listImages,
    deleteImage,
    updateImage,
    listTags,
    getCustomDomain,
    generateImageToken,
  } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { downloadImage as downloadImageUtil } from '$lib/utils/download';
  import { getImageViewMode, setImageViewMode } from '$lib/utils/preferences';
  import { useKeyboardNavigation } from '$lib/utils/useKeyboardNavigation.svelte';
  import { useIsDesktop } from '$lib/utils/useMediaQuery.svelte';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource, TagResource, CustomDomainResource } from '$shared/types';
  import AIAnalysisSection from '$lib/components/image-details/AIAnalysisSection.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';

  const [send, receive] = crossfade({
    duration: 300,
    easing: cubicOut,
  });

  // State
  let loading = $state(true);
  let image = $state<ImageResource | null>(null);
  let notFound = $state(false);
  let retryAttempted = $state(false);
  let tags = $state<TagResource[]>([]);
  let showDeleteDialog = $state(false);
  let showEditModal = $state(false);
  let isExpanded = $state(false);
  let albumImages = $state<ImageResource[]>([]);
  let currentImageIndex = $state(-1);
  let lastLoadedFilename = $state<string>('');
  let customDomain = $state<CustomDomainResource | null>(null);
  let selectedVariant = $state<string | undefined>(undefined);
  let selectedCustomParams = $state<Record<string, string | number>>({});
  let encryptedTokenUrl = $state<string | null>(null);
  let manualTokenUrl = $state<string | null>(null);
  let tokenGenerationError = $state(false);

  // Responsive detection
  const isDesktop = useIsDesktop();

  // Derived state
  const hasPrevious = $derived(currentImageIndex > 0);
  const hasNext = $derived(currentImageIndex < albumImages.length - 1 && currentImageIndex >= 0);
  const previousImage = $derived(hasPrevious ? albumImages[currentImageIndex - 1] : null);
  const nextImage = $derived(hasNext ? albumImages[currentImageIndex + 1] : null);
  const shortUrlDisplay = $derived.by(() => {
    if (!image?.urls?.default) return '';
    const host =
      customDomain?.status === 'active' ? customDomain.hostname : new URL(image.urls.default).host;
    return `${host}/${image.id}`;
  });

  const displayUrl = $derived.by(() => {
    if (!image) return '';
    if (image.status?.is_encrypted) {
      return manualTokenUrl || encryptedTokenUrl || '';
    }
    return image.urls?.default || '';
  });

  // Tags map for O(1) lookups
  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  // Data loading
  async function loadImage(isRetry = false) {
    const album = $page.params.album;
    const filename = $page.params.filename;

    if (lastLoadedFilename === filename && !isRetry) {
      return;
    }

    try {
      loading = true;
      notFound = false;
      encryptedTokenUrl = null;
      manualTokenUrl = null;
      tokenGenerationError = false;

      const [imagesRes, tagsRes] = await Promise.all([
        listImages({ album, limit: 200 }),
        listTags(),
      ]);

      albumImages = imagesRes.data;
      const foundIndex = albumImages.findIndex((img) => img.filename === filename);

      if (foundIndex === -1) {
        if (!retryAttempted && !isRetry) {
          retryAttempted = true;
          setTimeout(() => loadImage(true), 1000);
          return;
        }
        notFound = true;
        return;
      }

      image = albumImages[foundIndex];
      currentImageIndex = foundIndex;
      tags = tagsRes.data;
      lastLoadedFilename = filename;

      // Auto-generate token for encrypted images (5 min preview token)
      if (image.status.is_encrypted) {
        try {
          const tokenData = await generateImageToken(image.id, {
            variant: 'original',
            expires_in: 300,
          });
          encryptedTokenUrl = tokenData.url;
          tokenGenerationError = false;
        } catch (err) {
          handleError(err, {
            operation: 'Generate preview token',
            component: 'GalleryImagePage',
          });
          tokenGenerationError = true;
        }
      }
    } catch (err) {
      handleError(err, {
        operation: 'Load image details',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
      goto('/app/images');
    } finally {
      loading = false;
    }
  }

  // Navigation
  function navigateToPrevious() {
    if (!hasPrevious || !previousImage) return;
    const album = $page.params.album;
    goto(`/app/albums/${album}/${previousImage.filename}`);
  }

  function navigateToNext() {
    if (!hasNext || !nextImage) return;
    const album = $page.params.album;
    goto(`/app/albums/${album}/${nextImage.filename}`);
  }

  async function retryTokenGeneration() {
    if (!image) return;
    tokenGenerationError = false;
    try {
      const tokenData = await generateImageToken(image.id, {
        variant: 'original',
        expires_in: 300,
      });
      encryptedTokenUrl = tokenData.url;
      toast.success('Access token generated');
    } catch (err) {
      handleError(err, {
        operation: 'Retry token generation',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
      tokenGenerationError = true;
    }
  }

  // Actions
  async function copyUrl() {
    if (!image) return;
    try {
      await navigator.clipboard.writeText(displayUrl);
      toast.success('URL copied to clipboard');
    } catch (err) {
      handleError(err, {
        operation: 'Copy URL',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
    }
  }

  async function sharePublicUrl() {
    if (!image) return;
    const publicUrl = `${window.location.origin}/u/${image.owner}/${image.album}/${image.filename}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: image.filename,
          text: `Check out this image: ${image.filename}`,
          url: publicUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          handleError(err, {
            operation: 'Share URL',
            component: 'GalleryImagePage',
          });
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(publicUrl);
        toast.success('Public URL copied to clipboard');
      } catch (err) {
        handleError(err, {
          operation: 'Copy public URL',
          component: 'GalleryImagePage',
        });
        toast.fromError(err);
      }
    }
  }

  async function copyShortUrl() {
    if (!image?.urls?.default) return;
    const url = new URL(image.urls.default);
    const host = customDomain?.status === 'active' ? customDomain.hostname : url.host;
    const protocol = host.includes('localhost') ? 'http://' : 'https://';
    const path = customDomain?.status === 'active' ? `/${image.id}` : `/i/${image.id}`;
    const shortUrl = `${protocol}${host}${path}`;
    try {
      await navigator.clipboard.writeText(shortUrl);
      toast.success('Short URL copied to clipboard');
    } catch (err) {
      handleError(err, {
        operation: 'Copy short URL',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
    }
  }

  async function downloadImage() {
    if (!image) return;
    try {
      await downloadImageUtil(displayUrl, image.filename);
      toast.success('Download started');
    } catch (err) {
      handleError(err, {
        operation: 'Download image',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
    }
  }

  async function handleEditSave(data: {
    tags: string[];
    alt: string;
    visibility: 'public' | 'private' | 'unlisted';
  }) {
    if (!image) return;
    try {
      await updateImage(image.id, {
        tags: data.tags,
        alt: data.alt,
        visibility: data.visibility,
      });
      image = { ...image, tags: data.tags, alt: data.alt, visibility: data.visibility };
      toast.success('Image updated successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Update image',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
      throw err;
    }
  }

  async function confirmDelete() {
    if (!image) return;
    try {
      await deleteImage(image.id);
      toast.success('Image deleted successfully');
      goto('/app/images');
    } catch (err) {
      handleError(err, {
        operation: 'Delete image',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
    }
  }

  function handleVariantSelect(
    variant: string | null,
    customParams?: Record<string, string | number>
  ) {
    if (variant) {
      selectedVariant = variant;
      selectedCustomParams = {};
    } else if (customParams) {
      selectedVariant = undefined;
      selectedCustomParams = customParams;
    }
  }

  // Keyboard navigation
  useKeyboardNavigation({
    onPrevious: navigateToPrevious,
    onNext: navigateToNext,
    onEscape: () => {
      if (isExpanded) isExpanded = false;
    },
    isEnabled: () => !showEditModal && !showDeleteDialog,
  });

  // Lifecycle & effects
  onMount(async () => {
    if (isDesktop.matches) {
      const savedMode = getImageViewMode();
      if (savedMode === 'expanded') {
        isExpanded = true;
      }
    }
    try {
      customDomain = await getCustomDomain();
    } catch {
      // No custom domain configured
    }
    loadImage();
  });

  $effect(() => {
    const currentFilename = $page.params.filename;
    if (currentFilename !== lastLoadedFilename) {
      loadImage();
    }
  });

  $effect(() => {
    if (isDesktop.matches) {
      setImageViewMode(isExpanded ? 'expanded' : 'regular');
    }
  });

  // Intelligent preloading: Load next image after current page is ready
  // Only runs when: (1) current page loaded, (2) next image exists, (3) not last in album
  // Preloads both: (a) SvelteKit page data, (b) image asset
  // Auto-cleans up when navigating or unmounting
  $effect(() => {
    if (!loading && hasNext && nextImage) {
      const timeout = setTimeout(() => {
        const album = $page.params.album;
        const nextUrl = `/app/albums/${album}/${nextImage.filename}`;

        // Prefetch next page data (SvelteKit route)
        const prefetchLink = document.createElement('link');
        prefetchLink.rel = 'prefetch';
        prefetchLink.href = nextUrl;
        document.head.appendChild(prefetchLink);

        // Preload next image asset (browser cache)
        const preloadLink = document.createElement('link');
        preloadLink.rel = 'preload';
        preloadLink.as = 'image';
        preloadLink.href = nextImage.urls.default;
        document.head.appendChild(preloadLink);

        return () => {
          prefetchLink.remove();
          preloadLink.remove();
        };
      }, 300);

      return () => clearTimeout(timeout);
    }
  });
</script>

<PageMeta
  route="image"
  dynamic={{ imageName: image?.filename || 'Image', albumName: $page.params.album }}
  ogContext={{ imageUrl: image?.urls?.default }}
/>

{#if loading}
  <ImageViewerSkeleton {isExpanded} />
{:else if notFound}
  <NotFound
    title="Image Not Found"
    message={`The image "${$page.params.filename}" could not be found in the "${$page.params.album}" album.`}
    icon={Cat}
    actions={[
      {
        label: 'View Album',
        href: `/app/albums/${$page.params.album}`,
        icon: Album,
        variant: 'primary',
      },
      { label: 'All Images', href: '/app/images' },
    ]}
  />
{:else if image}
  <div class="space-y-6">
    <!-- Header -->
    <div
      class="flex flex-wrap gap-4 items-center flex-col md:flex-row justify-center md:justify-between"
    >
      <div class="min-w-0 flex-1">
        <h1 class="text-2xl font-bold mb-1 truncate max-w-[86vw]">{image.filename}</h1>
        <div class="hidden md:flex items-center gap-2 flex-wrap">
          <a
            href="/app/albums/{image.album}"
            class="badge badge-sm badge-primary gap-1 hover:badge-primary hover:brightness-110 transition-all"
          >
            <Album class="w-3 h-3" />
            {image.album}
          </a>
          {#each image.tags as tag (tag)}
            <TagChip {tag} color={tagsMap.get(tag)?.color} />
          {/each}
          {#if image.visibility === 'private'}
            <span class="badge badge-ghost badge-sm">Private</span>
          {:else if image.visibility === 'unlisted'}
            <span class="badge badge-info badge-sm">Unlisted</span>
          {:else}
            <span class="badge badge-success badge-sm">Public</span>
          {/if}
          {#if image.status.is_encrypted}
            <span class="badge badge-warning badge-sm gap-1">
              <Lock class="w-3 h-3" />
              Encrypted
            </span>
          {/if}
          <button
            type="button"
            class="badge badge-soft badge-primary badge-sm gap-1 truncate text-base-content/60 hover:text-base-content transition-all cursor-pointer"
            title="Click to copy short URL"
            onclick={copyShortUrl}
          >
            <Link class="w-3 h-3" />
            {shortUrlDisplay}
          </button>
        </div>
      </div>
      <ImageActionToolbar
        onCopy={copyUrl}
        onDownload={downloadImage}
        onEdit={() => (showEditModal = true)}
        onDelete={() => (showDeleteDialog = true)}
        onShare={sharePublicUrl}
        isEncrypted={image.status.is_encrypted}
        hasTokenUrl={!!manualTokenUrl}
        visibility={image.visibility}
      />
    </div>

    {#if isExpanded}
      <!-- Expanded Layout -->
      <div class="space-y-6" in:fade={{ duration: 300, easing: cubicOut }}>
        {#key image.id}
          <ImageContainer
            {image}
            {isExpanded}
            {hasPrevious}
            {hasNext}
            onToggleExpand={() => (isExpanded = false)}
            onPrevious={navigateToPrevious}
            onNext={navigateToNext}
            {encryptedTokenUrl}
            {tokenGenerationError}
            onRetryToken={retryTokenGeneration}
          />
        {/key}

        <div
          class="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
          in:fly={{ y: 20, duration: 400, delay: 150, easing: cubicOut }}
        >
          <div class="md:col-span-2 space-y-6">
            <EmbedCodesSection
              {image}
              externalSelectedSize={selectedVariant}
              externalCustomParams={selectedCustomParams}
              encryptedTokenUrl={manualTokenUrl}
            />
          </div>
          <EncryptionSection
            {image}
            isPublic={image.visibility === 'public'}
            onTokenGenerated={(url) => {
              encryptedTokenUrl = url;
              manualTokenUrl = url;
            }}
          />
          {#if !image.status.is_encrypted}
            <VariantsList imageId={image.id} onVariantSelect={handleVariantSelect} />
          {/if}
          <ExpirationSection {image} onUpdate={(updatedImage) => (image = updatedImage)} />
          <ImageStatsSection {image} />
          <ImageDetailsSection {image} />
          {#if !image.status.is_encrypted}
            <AIAnalysisSection {image} />
          {/if}
          <ExifViewer {image} />
        </div>
      </div>
    {:else}
      <!-- Regular Layout -->
      <div class="space-y-6" in:fade={{ duration: 300, easing: cubicOut }}>
        <div class="grid gap-6 lg:grid-cols-2">
          <div class="space-y-4">
            {#key image.id}
              <div in:receive={{ key: image.id }} out:send={{ key: image.id }}>
                <ImageContainer
                  {image}
                  {isExpanded}
                  {hasPrevious}
                  {hasNext}
                  onToggleExpand={() => (isExpanded = true)}
                  onPrevious={navigateToPrevious}
                  onNext={navigateToNext}
                  {encryptedTokenUrl}
                  {tokenGenerationError}
                  onRetryToken={retryTokenGeneration}
                />
              </div>
            {/key}
            <div class="flex gap-2 justify-center" in:fade={{ duration: 300, delay: 100 }}>
              <button
                type="button"
                onclick={navigateToPrevious}
                disabled={!hasPrevious}
                class="btn btn-sm gap-2"
                class:btn-disabled={!hasPrevious}
                aria-label="Previous image (Left arrow key)"
              >
                <ChevronLeft class="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                onclick={navigateToNext}
                disabled={!hasNext}
                class="btn btn-sm gap-2"
                class:btn-disabled={!hasNext}
                aria-label="Next image (Right arrow key)"
              >
                Next
                <ChevronRight class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="space-y-4" in:fly={{ x: 20, duration: 400, easing: cubicOut }}>
            <EncryptionSection
              {image}
              isPublic={image.visibility === 'public'}
              onTokenGenerated={(url) => {
                encryptedTokenUrl = url;
                manualTokenUrl = url;
              }}
            />
            <EmbedCodesSection
              {image}
              externalSelectedSize={selectedVariant}
              externalCustomParams={selectedCustomParams}
              encryptedTokenUrl={manualTokenUrl}
            />
          </div>
        </div>
      </div>
      <div class="grid gap-6 lg:grid-cols-2" in:fade={{ duration: 300, easing: cubicOut }}>
        <ImageDetailsSection {image} />
        {#if !image.status.is_encrypted}
          <VariantsList imageId={image.id} onVariantSelect={handleVariantSelect} />
        {/if}
        <ImageStatsSection {image} />
        <ExpirationSection {image} onUpdate={(updatedImage) => (image = updatedImage)} />
        <ExifViewer {image} />
        {#if !image.status.is_encrypted}
          <AIAnalysisSection {image} />
        {/if}
      </div>
    {/if}
  </div>
{/if}

<EditImageModal
  bind:isOpen={showEditModal}
  {image}
  onSave={handleEditSave}
  onCancel={() => (showEditModal = false)}
/>

<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Image?"
  message="Are you sure you want to delete '{image?.filename}'? This action cannot be undone."
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={() => (showDeleteDialog = false)}
/>
