<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { fade, fly, crossfade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';

  const [send, receive] = crossfade({
    duration: 300,
    easing: cubicOut,
  });
  import {
    Trash2,
    Pencil,
    Album,
    ClipboardCopy,
    ImageDown,
    Cat,
    Expand,
    Minimize2,
    ChevronLeft,
    ChevronRight,
  } from 'lucide-svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import ImageDetailsSection from '$lib/components/image-details/ImageDetailsSection.svelte';
  import ExifViewer from '$lib/components/image-details/ExifViewer.svelte';
  import { listImages, deleteImage, updateImage, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { downloadImage as downloadImageUtil } from '$lib/utils/download';
  import { getImageViewMode, setImageViewMode } from '$lib/utils/preferences';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource, TagResource } from '$shared/types';

  let loading = $state(true);
  let image = $state<ImageResource | null>(null);
  let notFound = $state(false);
  let retryAttempted = $state(false);
  let tags = $state<TagResource[]>([]);
  let showDeleteDialog = $state(false);
  let showEditModal = $state(false);
  let isExpanded = $state(false);
  let imageContainerHovered = $state(false);
  let albumImages = $state<ImageResource[]>([]);
  let currentImageIndex = $state(-1);
  let lastLoadedFilename = $state<string>('');

  // Derived navigation state
  const hasPrevious = $derived(currentImageIndex > 0);
  const hasNext = $derived(currentImageIndex < albumImages.length - 1 && currentImageIndex >= 0);
  const previousImage = $derived(hasPrevious ? albumImages[currentImageIndex - 1] : null);
  const nextImage = $derived(hasNext ? albumImages[currentImageIndex + 1] : null);

  // Create a performant tags map for O(1) color lookups
  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  async function loadImage(isRetry = false) {
    const album = $page.params.album;
    const filename = $page.params.filename;

    // Prevent loading the same image multiple times
    if (lastLoadedFilename === filename && !isRetry) {
      return;
    }

    try {
      loading = true;
      notFound = false;

      // Find the image by album and filename
      // Use a reasonable limit since we're filtering client-side
      const [imagesRes, tagsRes] = await Promise.all([
        listImages({ album, limit: 200 }),
        listTags(),
      ]);

      // Store all album images for navigation
      albumImages = imagesRes.data;

      const foundIndex = albumImages.findIndex((img) => img.filename === filename);

      if (foundIndex === -1) {
        // If not found and we haven't retried yet, wait 1s and retry once
        if (!retryAttempted && !isRetry) {
          retryAttempted = true;
          setTimeout(() => loadImage(true), 1000);
          return;
        }

        // After retry or if this was already a retry, show not found
        notFound = true;
        return;
      }

      image = albumImages[foundIndex];
      currentImageIndex = foundIndex;
      tags = tagsRes.data;
      lastLoadedFilename = filename;
    } catch (err) {
      console.error('Gallery page error:', err);
      handleError(err, {
        operation: 'Load image details',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
      // On error, redirect to images list
      goto('/app/images');
    } finally {
      loading = false;
    }
  }

  // Check if device is mobile
  function isMobile(): boolean {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 1024; // lg breakpoint
  }

  // Keyboard navigation handler
  function handleKeydown(event: KeyboardEvent) {
    // Ignore if user is typing in an input/textarea
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }

    // Ignore if a modal is open
    if (showEditModal || showDeleteDialog) {
      return;
    }

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        navigateToPrevious();
        break;
      case 'ArrowRight':
        event.preventDefault();
        navigateToNext();
        break;
      case 'Escape':
        if (isExpanded) {
          event.preventDefault();
          isExpanded = false;
        }
        break;
    }
  }

  onMount(() => {
    // Load saved preference on mount (but not on mobile)
    if (!isMobile()) {
      const savedMode = getImageViewMode();
      if (savedMode === 'expanded') {
        isExpanded = true;
      }
    }

    // Set up keyboard navigation
    window.addEventListener('keydown', handleKeydown);

    loadImage();

    // Cleanup
    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  });

  // Watch for URL changes (when navigating between images)
  $effect(() => {
    const currentFilename = $page.params.filename;

    // When filename in URL changes and differs from what we last loaded, reload
    if (currentFilename !== lastLoadedFilename) {
      loadImage();
    }
  });

  // Save preference whenever view mode changes (but not on mobile)
  $effect(() => {
    if (!isMobile()) {
      setImageViewMode(isExpanded ? 'expanded' : 'regular');
    }
  });

  function navigateToPrevious() {
    if (!hasPrevious || !previousImage) return;
    const album = $page.params.album;
    const url = `/app/albums/${album}/${previousImage.filename}`;
    goto(url);
  }

  function navigateToNext() {
    if (!hasNext || !nextImage) return;
    const album = $page.params.album;
    const url = `/app/albums/${album}/${nextImage.filename}`;
    goto(url);
  }

  function openEditModal() {
    showEditModal = true;
  }

  async function handleEditSave(data: { tags: string[]; alt: string }) {
    if (!image) return;

    try {
      await updateImage(image.id, {
        tags: data.tags,
        alt: data.alt,
      });

      // Update local image state to reflect changes
      image = {
        ...image,
        tags: data.tags,
        alt: data.alt,
      };

      toast.success('Image updated successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Update image',
        component: 'GalleryImagePage',
      });
      toast.fromError(err);
      throw err; // Re-throw so modal knows save failed
    }
  }

  function handleEditCancel() {
    showEditModal = false;
  }

  function openDeleteDialog() {
    showDeleteDialog = true;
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

  function cancelDelete() {
    showDeleteDialog = false;
  }

  async function copyUrl() {
    if (!image) return;

    try {
      await navigator.clipboard.writeText(image.urls.default);
      toast.success('URL copied to clipboard');
    } catch (err) {
      console.error('Failed to copy URL:', err);
      toast.error('Failed to copy URL');
    }
  }

  async function downloadImage() {
    if (!image) return;

    try {
      await downloadImageUtil(image.urls.default, image.filename);
      toast.success('Download started');
    } catch (err) {
      console.error('Failed to download image:', err);
      toast.error('Failed to download image');
    }
  }
</script>

<svelte:head>
  <title>{image?.filename || 'Image'} - PixelFlare CDN</title>
</svelte:head>

{#if loading}
  <!-- Skeleton Loading State -->
  <div class="space-y-6">
    <!-- Header Skeleton -->
    <div class="flex items-center justify-between">
      <div class="space-y-3 flex-1">
        <div class="skeleton h-8 w-64"></div>
        <div class="flex gap-2">
          <div class="skeleton h-6 w-24"></div>
          <div class="skeleton h-6 w-20"></div>
          <div class="skeleton h-6 w-20"></div>
        </div>
      </div>
      <div class="flex gap-2">
        <div class="skeleton h-10 w-28"></div>
        <div class="skeleton h-10 w-32"></div>
        <div class="skeleton h-10 w-20"></div>
        <div class="skeleton h-10 w-24"></div>
      </div>
    </div>

    {#if isExpanded}
      <!-- Expanded View Skeleton -->
      <div class="flex items-center gap-4">
        <!-- Previous Button Skeleton -->
        <div class="skeleton h-16 w-16 rounded-full shrink-0"></div>

        <!-- Full-width Image Skeleton -->
        <div class="card bg-base-200 shadow-lg flex-1">
          <div class="card-body">
            <div class="skeleton w-full" style="height: calc(80vh - 12rem);"></div>
          </div>
        </div>

        <!-- Next Button Skeleton -->
        <div class="skeleton h-16 w-16 rounded-full shrink-0"></div>
      </div>

      <!-- Details Grid Skeleton -->
      <div class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-10 w-full"></div>
          </div>
        </div>
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-4 w-full"></div>
          </div>
        </div>
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-4 w-full"></div>
          </div>
        </div>
      </div>
    {:else}
      <!-- Regular View Skeleton -->
      <div class="grid gap-6 lg:grid-cols-2">
        <!-- Image Preview Skeleton -->
        <div class="space-y-4">
          <div class="card bg-base-200 shadow-lg">
            <div class="card-body">
              <div class="skeleton aspect-video w-full"></div>
            </div>
          </div>
          <!-- Navigation Buttons Skeleton -->
          <div class="flex gap-2 justify-center">
            <div class="skeleton h-8 w-24"></div>
            <div class="skeleton h-8 w-20"></div>
          </div>
        </div>

        <!-- Details Skeleton -->
        <div class="space-y-4">
          <div class="card bg-base-200 shadow-lg">
            <div class="card-body space-y-3">
              <div class="skeleton h-6 w-32"></div>
              <div class="skeleton h-10 w-full"></div>
              <div class="skeleton h-10 w-full"></div>
            </div>
          </div>

          <div class="card bg-base-200 shadow-lg">
            <div class="card-body space-y-3">
              <div class="skeleton h-6 w-32"></div>
              <div class="skeleton h-4 w-full"></div>
              <div class="skeleton h-4 w-full"></div>
              <div class="skeleton h-4 w-3/4"></div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
{:else if notFound}
  <!-- Image Not Found State -->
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
  <!-- Image is found, display it and it's info -->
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
            class="badge badge-primary gap-1 hover:badge-primary hover:brightness-110 transition-all"
          >
            <Album class="w-3 h-3" />
            {image.album}
          </a>
          {#each image.tags as tag (tag)}
            <TagChip {tag} color={tagsMap.get(tag)?.color} />
          {/each}
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-primary btn-xs sm:btn-sm md:btn-md" onclick={copyUrl}>
          <ClipboardCopy class="w-4 h-4" />
          Copy URL
        </button>
        <button class="btn btn-accent btn-xs sm:btn-sm md:btn-md" onclick={downloadImage}>
          <ImageDown class="w-4 h-4" />
          Download
        </button>
        <button class="btn btn-info btn-xs sm:btn-sm md:btn-md" onclick={openEditModal}>
          <Pencil class="w-4 h-4" />
          Edit
        </button>
        <button class="btn btn-error btn-xs sm:btn-sm md:btn-md" onclick={openDeleteDialog}>
          <Trash2 class="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>

    {#if isExpanded}
      <!-- Expanded Layout: Full-width image with details below -->
      <div class="space-y-6" in:fade={{ duration: 300, easing: cubicOut }}>
        <!-- Full-width Image Container with Navigation -->
        <div class="relative">
          <!-- Image Container -->
          {#key image.id}
            <div
              class="relative"
              role="group"
              onmouseenter={() => (imageContainerHovered = true)}
              onmouseleave={() => (imageContainerHovered = false)}
              in:receive={{ key: image.id }}
              out:send={{ key: image.id }}
            >
              <div class="card bg-base-200 shadow-lg">
                <figure class="p-4">
                  <img
                    src={image.urls.default}
                    alt={image.alt || image.filename}
                    class="w-full h-auto max-h-[calc(100vh-12rem)] object-contain rounded-lg"
                  />
                </figure>
              </div>

              <!-- Minimize Button (visible on hover, hidden on mobile) -->
              <button
                type="button"
                onclick={() => (isExpanded = false)}
                class="absolute top-6 right-6 btn btn-circle btn-sm {imageContainerHovered
                  ? 'opacity-100'
                  : 'opacity-0'} transition-opacity duration-200 bg-base-100/80 hover:bg-base-100 backdrop-blur-sm hidden lg:flex z-10"
              >
                <Minimize2 class="w-4 h-4" />
              </button>
            </div>
          {/key}

          <!-- Large Navigation Hit Areas (fixed position, always in same spot) -->
          <!-- Previous Navigation Area -->
          {#if hasPrevious}
            <button
              type="button"
              onclick={navigateToPrevious}
              class="absolute left-0 top-0 bottom-0 w-24 md:w-32 flex items-center justify-start pl-4 group hover:bg-gradient-to-r hover:from-base-300/20 hover:to-transparent transition-all"
              aria-label="Previous image"
            >
              <div
                class="btn btn-circle btn-lg bg-base-100/80 group-hover:bg-base-100 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
              >
                <ChevronLeft class="w-6 h-6" />
              </div>
            </button>
          {/if}

          <!-- Next Navigation Area -->
          {#if hasNext}
            <button
              type="button"
              onclick={navigateToNext}
              class="absolute right-0 top-0 bottom-0 w-24 md:w-32 flex items-center justify-end pr-4 group hover:bg-gradient-to-l hover:from-base-300/20 hover:to-transparent transition-all"
              aria-label="Next image"
            >
              <div
                class="btn btn-circle btn-lg bg-base-100/80 group-hover:bg-base-100 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
              >
                <ChevronRight class="w-6 h-6" />
              </div>
            </button>
          {/if}
        </div>

        <!-- Details Below -->
        <div
          class="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
          in:fly={{ y: 20, duration: 400, delay: 150, easing: cubicOut }}
        >
          <EmbedCodesSection {image} />
          <ImageDetailsSection {image} />
          <ExifViewer {image} />
        </div>
      </div>
    {:else}
      <!-- Regular Layout: Side-by-side grid -->
      <div class="space-y-6" in:fade={{ duration: 300, easing: cubicOut }}>
        <div class="grid gap-6 lg:grid-cols-2">
          <!-- Image Preview with Expand Button and Navigation -->
          <div class="space-y-4">
            {#key image.id}
              <div
                class="relative"
                role="group"
                onmouseenter={() => (imageContainerHovered = true)}
                onmouseleave={() => (imageContainerHovered = false)}
                in:receive={{ key: image.id }}
                out:send={{ key: image.id }}
              >
                <div class="card bg-base-200 shadow-lg h-fit">
                  <figure class="p-4">
                    <img
                      src={image.urls.default}
                      alt={image.alt || image.filename}
                      class="w-full rounded-lg"
                    />
                  </figure>
                </div>

                <!-- Expand Button (visible on hover, hidden on mobile) -->
                <button
                  type="button"
                  onclick={() => (isExpanded = true)}
                  class="absolute top-6 right-6 btn btn-circle btn-sm {imageContainerHovered
                    ? 'opacity-100'
                    : 'opacity-0'} transition-opacity duration-200 bg-base-100/80 hover:bg-base-100 backdrop-blur-sm hidden lg:flex"
                >
                  <Expand class="w-4 h-4" />
                </button>
              </div>
            {/key}

            <!-- Navigation Buttons -->
            <div class="flex gap-2 justify-center" in:fade={{ duration: 300, delay: 100 }}>
              <button
                type="button"
                onclick={navigateToPrevious}
                disabled={!hasPrevious}
                class="btn btn-sm gap-2"
                class:btn-disabled={!hasPrevious}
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
              >
                Next
                <ChevronRight class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Details -->
          <div class="space-y-4" in:fly={{ x: 20, duration: 400, easing: cubicOut }}>
            <EmbedCodesSection {image} />
            <ImageDetailsSection {image} />
            <ExifViewer {image} />
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}

<!-- Edit Image Modal -->
<EditImageModal
  bind:isOpen={showEditModal}
  {image}
  onSave={handleEditSave}
  onCancel={handleEditCancel}
/>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Image?"
  message="Are you sure you want to delete '{image?.filename}'? This action cannot be undone."
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
