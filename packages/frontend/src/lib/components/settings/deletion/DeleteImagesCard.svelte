<script lang="ts">
  import { onMount } from 'svelte';
  import { ChevronDown, ChevronRight, Trash2 } from '@lucide/svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import { listImages, bulkDeleteImages } from '$lib/api/client';
  import type { ImageResource } from '@pixflare/shared/types';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';

  const API_BULK_DELETE_LIMIT = 100;

  let loading = $state(true);
  let deleting = $state(false);
  let imagesByAlbum = $state<Map<string, ImageResource[]>>(new Map());
  let selectedImages = $state<Set<string>>(new Set());
  let expandedAlbums = $state<Set<string>>(new Set());
  let showDeleteDialog = $state(false);

  onMount(async () => {
    await loadImages();
  });

  async function loadImages() {
    loading = true;
    try {
      // Fetch all images using pagination
      const allImages: ImageResource[] = [];
      let cursor: string | undefined = undefined;
      let hasMore = true;

      while (hasMore) {
        const response = await listImages({
          limit: 200,
          cursor,
          include_metadata: false,
        });
        allImages.push(...response.data);

        if (response.next_cursor) {
          cursor = response.next_cursor;
        } else {
          hasMore = false;
        }
      }

      // Group images by album
      const grouped = new Map<string, ImageResource[]>();
      for (const image of allImages) {
        const album = image.album || 'images';
        if (!grouped.has(album)) {
          grouped.set(album, []);
        }
        grouped.get(album)!.push(image);
      }

      // Sort albums alphabetically
      imagesByAlbum = new Map([...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0])));
    } catch (err) {
      handleError(err, {
        operation: 'Load images',
        component: 'DeleteImagesCard',
        toast: 'Failed to load images',
      });
    } finally {
      loading = false;
    }
  }

  function toggleAlbum(album: string) {
    if (expandedAlbums.has(album)) {
      expandedAlbums.delete(album);
    } else {
      expandedAlbums.add(album);
    }
    expandedAlbums = new Set(expandedAlbums);
  }

  function toggleImage(imageId: string) {
    if (selectedImages.has(imageId)) {
      selectedImages.delete(imageId);
    } else {
      selectedImages.add(imageId);
    }
    selectedImages = new Set(selectedImages);
  }

  function toggleAlbumSelection(album: string) {
    const images = imagesByAlbum.get(album) || [];
    const allSelected = images.length > 0 && images.every((img) => selectedImages.has(img.id));

    if (allSelected) {
      // Deselect all in this album
      for (const img of images) {
        selectedImages.delete(img.id);
      }
    } else {
      // Select all in this album
      for (const img of images) {
        selectedImages.add(img.id);
      }
    }
    selectedImages = new Set(selectedImages);
  }

  function selectAll() {
    selectedImages = new Set();
    for (const images of imagesByAlbum.values()) {
      for (const img of images) {
        selectedImages.add(img.id);
      }
    }
  }

  function deselectAll() {
    selectedImages = new Set();
  }

  function handleDeleteClick() {
    if (selectedImages.size === 0) {
      toast.error('Please select at least one image');
      return;
    }
    if (selectedImages.size > API_BULK_DELETE_LIMIT) {
      toast.info(`Deleting ${selectedImages.size} images. This will be processed in batches.`);
    }
    showDeleteDialog = true;
  }

  async function confirmDelete() {
    showDeleteDialog = false;
    deleting = true;

    try {
      const imageIds = Array.from(selectedImages);
      let totalDeleted = 0;
      const totalFailed: string[] = [];

      // Process in batches if needed
      for (let i = 0; i < imageIds.length; i += API_BULK_DELETE_LIMIT) {
        const batch = imageIds.slice(i, i + API_BULK_DELETE_LIMIT);
        const result = await bulkDeleteImages(batch);
        totalDeleted += result.deleted;
        totalFailed.push(...result.failed);
      }

      if (totalFailed.length > 0) {
        toast.warning(
          `Deleted ${totalDeleted} images. Failed to delete ${totalFailed.length} images.`
        );
      } else {
        toast.success(`Successfully moved ${totalDeleted} images to recycle bin`);
      }

      // Reload images and clear selection
      selectedImages = new Set();
      await loadImages();
    } catch (err) {
      handleError(err, {
        operation: 'Bulk delete images',
        component: 'DeleteImagesCard',
        toast: 'Failed to delete images',
      });
    } finally {
      deleting = false;
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }

  const totalImages = $derived(
    Array.from(imagesByAlbum.values()).reduce((sum, images) => sum + images.length, 0)
  );

  const isAlbumFullySelected = $derived.by(() => {
    const result = new Map<string, boolean>();
    for (const [album, images] of imagesByAlbum.entries()) {
      result.set(album, images.length > 0 && images.every((img) => selectedImages.has(img.id)));
    }
    return result;
  });
</script>

<SettingsCard
  id="delete-images"
  title="Delete Images"
  description="Select images to permanently delete"
>
  {#if loading}
    <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
      <span class="loading loading-spinner"></span>
      <span>Loading images...</span>
    </div>
  {:else if totalImages === 0}
    <div class="mt-4 text-center py-8 opacity-70">
      <p>No images found</p>
    </div>
  {:else}
    <div class="mt-4 space-y-4">
      <!-- Action buttons -->
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" onclick={selectAll} class="btn btn-sm" disabled={deleting}>
          Select All
        </button>
        <button type="button" onclick={deselectAll} class="btn btn-sm" disabled={deleting}>
          Deselect All
        </button>
        <div class="flex-1"></div>
        <div class="text-sm opacity-70">
          {selectedImages.size} of {totalImages} selected
        </div>
      </div>

      <!-- Albums list -->
      <div class="space-y-2 max-h-96 overflow-y-auto">
        {#each [...imagesByAlbum.entries()] as [album, images]}
          <div class="border border-base-300 rounded-lg bg-base-100">
            <!-- Album header -->
            <button
              type="button"
              onclick={() => toggleAlbum(album)}
              class="w-full flex items-center gap-3 p-3 hover:bg-base-300 transition-colors rounded-t-lg"
            >
              {#if expandedAlbums.has(album)}
                <ChevronDown class="w-4 h-4" />
              {:else}
                <ChevronRight class="w-4 h-4" />
              {/if}
              <input
                type="checkbox"
                checked={isAlbumFullySelected.get(album)}
                onclick={(e) => {
                  e.stopPropagation();
                  toggleAlbumSelection(album);
                }}
                class="checkbox checkbox-sm"
                aria-label="Select all in {album}"
              />
              <span class="font-medium">{album}</span>
              <span class="text-sm opacity-60">({images.length})</span>
            </button>

            <!-- Album images -->
            {#if expandedAlbums.has(album)}
              <div class="p-3 pt-0 space-y-1 bg-base-300/30">
                {#each images as image}
                  <label
                    class="flex items-center gap-3 p-2 hover:bg-base-300 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedImages.has(image.id)}
                      onchange={() => toggleImage(image.id)}
                      class="checkbox checkbox-sm"
                      aria-label="Select {image.filename}"
                    />
                    <span class="text-sm font-mono truncate flex-1">{image.filename}</span>
                  </label>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>

      <!-- Delete button -->
      <div class="flex justify-end pt-2">
        <button
          type="button"
          onclick={handleDeleteClick}
          disabled={selectedImages.size === 0 || deleting}
          class="btn btn-error gap-2"
        >
          {#if deleting}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Trash2 class="w-4 h-4" />
          {/if}
          Delete Selected ({selectedImages.size})
        </button>
      </div>
    </div>
  {/if}
</SettingsCard>

<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete {selectedImages.size} {selectedImages.size === 1 ? 'image' : 'images'}?"
  message="The selected images will be moved to the recycle bin. They can be restored within 30 days before being permanently deleted."
  confirmLabel="Move to Recycle Bin"
  cancelLabel="Cancel"
  variant="warning"
  requireCheckbox={true}
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
