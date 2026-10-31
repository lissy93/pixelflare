<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { fade, fly, crossfade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { Album, Cat, ChevronLeft, ChevronRight } from '@lucide/svelte';

  import NotFound from '$lib/components/ui/NotFound.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import ReplaceImageModal from '$lib/components/images/ReplaceImageModal.svelte';
  import ImageEditorModal from '$lib/components/editor/ImageEditorModal.svelte';
  import MoveImageModal from '$lib/components/image-viewer/MoveImageModal.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import ImageDetailsSection from '$lib/components/image-details/ImageDetailsSection.svelte';
  import ImageStatsSection from '$lib/components/image-details/ImageStatsSection.svelte';
  import ExifViewer from '$lib/components/image-details/ExifViewer.svelte';
  import ImageViewerSkeleton from '$lib/components/image-viewer/ImageViewerSkeleton.svelte';
  import ImageActionToolbar from '$lib/components/image-viewer/ImageActionToolbar.svelte';
  import ImageContainer from '$lib/components/image-viewer/ImageContainer.svelte';
  import ShareModal from '$lib/components/ui/ShareModal.svelte';
  import ExpirationSection from '$lib/components/image-details/ExpirationSection.svelte';
  import VariantsList from '$lib/components/image-details/VariantsList.svelte';
  import EncryptionSection from '$lib/components/image-details/EncryptionSection.svelte';
  import ImageStatusBadges from '$lib/components/image-details/ImageStatusBadges.svelte';
  import LicenseSection from '$lib/components/image-details/LicenseSection.svelte';

  import {
    listImages,
    deleteImage,
    updateImage,
    getCustomDomain,
    generateImageToken,
    replaceImage,
    uploadImageFile,
    completeImageUpload,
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
  import { t, m } from '$lib/utils/language';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';

  const [send, receive] = crossfade({
    duration: 300,
    easing: cubicOut,
  });

  // State
  let loading = $state(true);
  let image = $state<ImageResource | null>(null);
  let notFound = $state(false);
  let retryAttempted = $state(false);
  const tags = $derived(tagsStore.tags);
  let showDeleteDialog = $state(false);
  let showEditModal = $state(false);
  let showReplaceModal = $state(false);
  let showEditorModal = $state(false);
  let showMoveModal = $state(false);
  let showShareModal = $state(false);
  let editorImageFile = $state<File | null>(null);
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

  // Check if image format is supported for editing (JPEG, PNG, WebP only)
  // Also disable for encrypted images
  const canEditImage = $derived.by(() => {
    if (!image) return false;
    if (image.status?.is_encrypted) return false;
    const SUPPORTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const contentType = image.info?.content_type || '';
    return SUPPORTED_FORMATS.includes(contentType.toLowerCase());
  });

  // Check if image can be moved
  // Disable for encrypted images and images with expiration
  const canMove = $derived.by(() => {
    if (!image) return false;
    if (image.status?.is_encrypted) return false;
    if (image.expiration_date) return false;
    return true;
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
    const album = page.params.album;
    const filename = page.params.filename;

    // Always set on this route, page.params is just typed across every route now
    if (!album || !filename) return;

    if (lastLoadedFilename === filename && !isRetry) {
      return;
    }

    try {
      loading = true;
      notFound = false;
      encryptedTokenUrl = null;
      manualTokenUrl = null;
      tokenGenerationError = false;

      tagsStore.fetch();
      albumsStore.fetch();
      const imagesRes = await listImages({ album, limit: 200 });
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
        toast: 'Failed to load image',
      });
      goto('/app/images');
    } finally {
      loading = false;
    }
  }

  // Navigation
  function navigateToPrevious() {
    if (!hasPrevious || !previousImage) return;
    const album = page.params.album;
    goto(`/app/albums/${album}/${previousImage.filename}`);
  }

  function navigateToNext() {
    if (!hasNext || !nextImage) return;
    const album = page.params.album;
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
        toast: 'Failed to generate access token',
      });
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
        toast: 'Failed to copy URL',
      });
    }
  }

  function sharePublicUrl() {
    showShareModal = true;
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
        toast: 'Failed to copy short URL',
      });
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
        toast: 'Failed to download image',
      });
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
        toast: 'Failed to update image',
      });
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
        toast: 'Failed to delete image',
      });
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

  function handleReplaceSuccess() {
    // Reload the image data after successful replacement
    // Add a small delay to ensure the new file is fully processed
    setTimeout(() => {
      loadImage(true);
    }, 500);
  }

  async function handleEditImage() {
    if (!image || !displayUrl) return;

    // Check if image is encrypted
    if (image.status?.is_encrypted) {
      toast.error('Cannot edit encrypted images. Please decrypt the image first.');
      return;
    }

    // Supported formats for the image editor (image-js library)
    const SUPPORTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const contentType = image.info?.content_type || '';

    // Check if format is supported
    if (!SUPPORTED_FORMATS.includes(contentType.toLowerCase())) {
      const formatName = contentType.split('/')[1]?.toUpperCase() || 'this format';
      toast.error(
        `Image editing is not supported for ${formatName} images. Only JPEG, PNG, and WebP formats are supported.`
      );
      return;
    }

    try {
      loading = true;

      // Fetch the image file from the display URL
      const response = await fetch(displayUrl);
      if (!response.ok) throw new Error('Failed to fetch image');

      const blob = await response.blob();

      // Validate blob
      if (!blob || blob.size === 0) {
        throw new Error('Failed to fetch image data');
      }

      // Create file with validated content type
      const file = new File([blob], image.filename, {
        type: contentType,
        lastModified: Date.now(),
      });

      // Set file which will trigger modal to mount, then show it
      editorImageFile = file;
      showEditorModal = true;
    } catch (err) {
      handleError(err, {
        operation: 'Load image for editing',
        component: 'GalleryImagePage',
        toast: 'Failed to load image for editing',
      });
    } finally {
      loading = false;
    }
  }

  async function handleEditorSave(blob: Blob) {
    if (!image) return;

    try {
      // Extract metadata from edited image
      const extractFileMetadata = async (
        blob: Blob
      ): Promise<{ width?: number; height?: number }> => {
        return new Promise((resolve) => {
          const img = new Image();
          const objectUrl = URL.createObjectURL(blob);

          img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve({ width: img.width, height: img.height });
          };

          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve({});
          };

          img.src = objectUrl;
        });
      };

      const metadata = await extractFileMetadata(blob);

      // Call replace API
      const updatedImage = await replaceImage(image.id, {
        content_type: blob.type,
        size_bytes: blob.size,
        width: metadata.width,
        height: metadata.height,
      });

      if (!updatedImage.upload?.upload_url) {
        throw new Error('No upload URL received');
      }

      // Convert blob to file for upload
      const file = new File([blob], image.filename, { type: blob.type });

      // Upload file with progress
      await uploadImageFile(updatedImage.upload.upload_url, file);

      // Mark upload as complete
      await completeImageUpload(image.id);

      toast.success('Image edited and replaced successfully');

      // Clear editor state
      editorImageFile = null;
      showEditorModal = false;

      // Reload the image data
      handleReplaceSuccess();
    } catch (err) {
      handleError(err, {
        operation: 'Replace image with edited version',
        component: 'GalleryImagePage',
        toast: 'Failed to save edited image',
      });
    }
  }

  function handleEditorClose() {
    // Clear the file which will unmount the modal component
    editorImageFile = null;
    showEditorModal = false;
  }

  function handleMove() {
    showMoveModal = true;
  }

  function handleMoveSuccess(newAlbum: string) {
    // Navigate to the new album location after successful move
    if (!image) return;
    goto(`/app/albums/${newAlbum}/${image.filename}`);
  }

  // Keyboard navigation
  useKeyboardNavigation({
    onPrevious: navigateToPrevious,
    onNext: navigateToNext,
    onEscape: () => {
      if (isExpanded) isExpanded = false;
    },
    isEnabled: () =>
      !showEditModal &&
      !showDeleteDialog &&
      !showReplaceModal &&
      !showEditorModal &&
      !showMoveModal,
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
    const currentFilename = page.params.filename;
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
        const album = page.params.album;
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
  dynamic={{ imageName: image?.filename || 'Image', albumName: page.params.album ?? '' }}
  ogContext={{ imageUrl: image?.urls?.default }}
/>

{#if loading}
  <ImageViewerSkeleton {isExpanded} />
{:else if notFound}
  <NotFound
    title={t(m.images_imageNotFound)}
    message={`The image "${page.params.filename}" could not be found in the "${page.params.album}" album.`}
    icon={Cat}
    actions={[
      {
        label: 'View Album',
        href: `/app/albums/${page.params.album}`,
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
        <div class="hidden md:flex">
          <ImageStatusBadges {image} {tagsMap} {shortUrlDisplay} onCopyShortUrl={copyShortUrl} />
        </div>
      </div>
      <ImageActionToolbar
        onCopy={copyUrl}
        onDownload={downloadImage}
        onEdit={() => (showEditModal = true)}
        onEditImage={handleEditImage}
        onMove={handleMove}
        onReplace={!image.status.is_encrypted ? () => (showReplaceModal = true) : undefined}
        onDelete={() => (showDeleteDialog = true)}
        onShare={sharePublicUrl}
        isEncrypted={image.status.is_encrypted}
        hasTokenUrl={!!manualTokenUrl}
        visibility={image.visibility}
        {canEditImage}
        {canMove}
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
            <VariantsList
              imageId={image.id}
              owner={image.owner}
              albumSlug={image.album}
              filename={image.filename}
              onVariantSelect={handleVariantSelect}
            />
          {/if}
          <ExpirationSection {image} onUpdate={(updatedImage) => (image = updatedImage)} />
          <ImageStatsSection {image} />
          <ImageDetailsSection {image} />
          {#if !image.status.is_encrypted}
            <AIAnalysisSection {image} />
          {/if}
          <ExifViewer {image} />
          <LicenseSection {image} />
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
                aria-label={t(m.image_previousImageArrow)}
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
                aria-label={t(m.image_nextImageArrow)}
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
          <VariantsList
            imageId={image.id}
            owner={image.owner}
            albumSlug={image.album}
            filename={image.filename}
            onVariantSelect={handleVariantSelect}
          />
        {/if}
        <ImageStatsSection {image} />
        <ExpirationSection {image} onUpdate={(updatedImage) => (image = updatedImage)} />
        <ExifViewer {image} />
        {#if !image.status.is_encrypted}
          <AIAnalysisSection {image} />
        {/if}
        <LicenseSection {image} />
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

<ReplaceImageModal
  bind:isOpen={showReplaceModal}
  {image}
  onSuccess={handleReplaceSuccess}
  onCancel={() => (showReplaceModal = false)}
/>

{#if editorImageFile}
  <ImageEditorModal
    open={showEditorModal}
    imageFile={editorImageFile}
    imageName={image?.filename || 'image'}
    onSave={handleEditorSave}
    onClose={handleEditorClose}
  />
{/if}

<MoveImageModal
  bind:isOpen={showMoveModal}
  {image}
  currentAlbum={page.params.album ?? ''}
  onSuccess={handleMoveSuccess}
  onCancel={() => (showMoveModal = false)}
/>

<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title={t(m.images_deleteImageConfirm)}
  message="Are you sure you want to delete '{image?.filename}'? This action cannot be undone."
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={() => (showDeleteDialog = false)}
/>

{#if image && image.visibility === 'public'}
  <ShareModal
    bind:isOpen={showShareModal}
    title={image.filename}
    url={`${typeof window !== 'undefined' ? window.location.origin : ''}/u/${image.owner}/${image.album}/${image.filename}`}
    shareText={`Check out this image: ${image.filename}`}
    onClose={() => (showShareModal = false)}
  />
{/if}
