<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Search, Trash2, AlertTriangle, Clock } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import { listImages, listTags, permanentlyDeleteImage } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION, DELETION_RETENTION_DAYS } from '@pixflare/config';
  import type { ImageResource, TagResource } from '$shared/types';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';

  let loading = $state(true);
  let loadingMore = $state(false);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let tags = $state<TagResource[]>([]);
  let searchQuery = $state('');
  let showDeleteDialog = $state(false);
  let imageToDelete = $state<ImageResource | null>(null);

  onMount(async () => {
    await Promise.all([loadDeletedImages(), loadExpiringImages(), loadTags()]);
  });

  async function loadDeletedImages(append = false) {
    if (append) {
      loadingMore = true;
    } else {
      loading = true;
      images = [];
      nextCursor = null;
    }

    try {
      const response = await listImages({
        limit: PAGINATION.DEFAULT_LIMIT * 2,
        cursor: append && nextCursor ? nextCursor : undefined,
        include_deleted: true,
      });

      // Filter to show deleted or expired images and sort by most recently deleted/expired first
      const now = new Date();
      const deletedImages = response.data
        .filter((img) => {
          const isDeleted = img.status.deleted_at !== null;
          const isExpired = img.expiration_date && new Date(img.expiration_date) <= now;
          return isDeleted || isExpired;
        })
        .sort((a, b) => {
          const aTime = a.status.deleted_at
            ? new Date(a.status.deleted_at).getTime()
            : a.expiration_date
              ? new Date(a.expiration_date).getTime()
              : 0;
          const bTime = b.status.deleted_at
            ? new Date(b.status.deleted_at).getTime()
            : b.expiration_date
              ? new Date(b.expiration_date).getTime()
              : 0;
          return bTime - aTime;
        });

      if (append) {
        images = [...images, ...deletedImages];
      } else {
        images = deletedImages;
      }

      nextCursor = response.next_cursor;
    } catch (err) {
      handleError(err, {
        operation: 'Load deleted images',
        component: 'RecycleBinPage',
      });
      toast.fromError(err);
    } finally {
      loading = false;
      loadingMore = false;
    }
  }

  function handleLoadMore() {
    loadDeletedImages(true);
  }

  async function loadTags() {
    try {
      const tagsRes = await listTags();
      tags = tagsRes.data;
    } catch (err) {
      handleError(err, {
        operation: 'Load tags',
        component: 'RecycleBinPage',
      });
      // Don't show toast for tag loading failures - it's not critical
    }
  }

  // Create a performant tags map for O(1) color lookups
  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  let expiringImages = $state<ImageResource[]>([]);

  const filteredImages = $derived(
    searchQuery
      ? images.filter((img) => img.filename.toLowerCase().includes(searchQuery.toLowerCase()))
      : images
  );

  const filteredExpiringImages = $derived(
    searchQuery
      ? expiringImages.filter((img) =>
          img.filename.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : expiringImages
  );

  async function loadExpiringImages() {
    try {
      const response = await listImages({ limit: 200 });
      expiringImages = response.data
        .filter((img) => img.expiration_date && !img.status.deleted_at)
        .sort((a, b) => {
          if (!a.expiration_date || !b.expiration_date) return 0;
          return new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime();
        });
    } catch (err) {
      handleError(err, {
        operation: 'Load expiring images',
        component: 'RecycleBinPage',
      });
    }
  }

  function handlePermanentDelete(image: ImageResource) {
    imageToDelete = image;
    showDeleteDialog = true;
  }

  async function confirmPermanentDelete() {
    if (!imageToDelete) return;

    showDeleteDialog = false;

    try {
      await permanentlyDeleteImage(imageToDelete.id);
      toast.success('Image permanently deleted');

      // Remove from list
      images = images.filter((img) => img.id !== imageToDelete!.id);
      imageToDelete = null;
    } catch (err) {
      handleError(err, {
        operation: 'Permanently delete image',
        component: 'RecycleBinPage',
      });
      toast.fromError(err);
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
    imageToDelete = null;
  }

  function getDaysUntilDeletion(image: ImageResource): number {
    const now = new Date();

    // If image is soft-deleted, calculate from deleted_at + retention days
    if (image.status.deleted_at) {
      const deletedDate = new Date(image.status.deleted_at);
      const expiryDate = new Date(
        deletedDate.getTime() + DELETION_RETENTION_DAYS * 24 * 60 * 60 * 1000
      );
      const daysLeft = Math.ceil((expiryDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
      return Math.max(0, daysLeft);
    }

    // If image is expired (not soft-deleted yet), show 0 days
    if (image.expiration_date && new Date(image.expiration_date) <= now) {
      return 0;
    }

    return 0;
  }
</script>

<PageMeta route="recycle-bin" />

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <div class="flex items-center gap-3">
      <Trash2 class="w-8 h-8 opacity-70" />
      <h1 class="text-3xl font-bold">Recycle Bin</h1>
    </div>
    {#if images.length > 0}
      <div class="text-sm opacity-70">
        {images.length} deleted {images.length === 1 ? 'item' : 'items'}
      </div>
    {/if}
  </div>

  <!-- Info Alerts -->
  <div class="space-y-2">
    <div class="alert alert-info alert-soft">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        class="stroke-current shrink-0 w-5 h-5"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        ></path>
      </svg>
      <span
        >Deleted images can be reinstated or immediately erased by right-clicking or using the
        multi-select</span
      >
    </div>
    <div class="alert alert-warning alert-soft">
      <AlertTriangle class="w-5 h-5" />
      <span
        >Images are automatically permanently deleted {DELETION_RETENTION_DAYS} days after deletion.</span
      >
    </div>
  </div>

  <!-- Search -->
  <div class="max-w-md">
    <label class="input input-bordered flex items-center gap-2">
      <Search class="w-5 h-5 opacity-70" />
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Search deleted images..."
        class="grow"
      />
    </label>
  </div>

  <!-- Deleted Images Grid -->
  {#if !loading && images.length === 0}
    <div class="text-center py-12">
      <Trash2 class="w-16 h-16 mx-auto opacity-30 mb-4" />
      <p class="text-lg opacity-70">No deleted images</p>
      <p class="text-sm opacity-50 mt-2">Deleted images will appear here</p>
    </div>
  {:else}
    <ImageGrid
      images={filteredImages}
      {loading}
      {tagsMap}
      showAlbumBadge={true}
      onPermanentDelete={handlePermanentDelete}
      showDeletionInfo={true}
      {getDaysUntilDeletion}
      variant="recycle-bin"
      onDataChange={() => loadDeletedImages()}
    />

    <!-- Pagination (only show when not searching) -->
    {#if !searchQuery}
      <Pagination
        hasMore={!!nextCursor}
        loading={loadingMore}
        onLoadMore={handleLoadMore}
        totalShown={images.length}
      />
    {/if}
  {/if}

  <!-- Expiring Images Section -->
  {#if expiringImages.length > 0}
    <div class="divider"></div>
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <Clock class="w-6 h-6 opacity-70" />
        <h2 class="text-2xl font-bold" id="expiring-soon">Expiring Soon</h2>
      </div>
      <div class="text-sm opacity-70">
        {expiringImages.length}
        {expiringImages.length === 1 ? 'image' : 'images'}
      </div>
    </div>
    <ImageGrid
      images={filteredExpiringImages}
      loading={false}
      {tagsMap}
      showAlbumBadge={true}
      showDeletionInfo={true}
      getDaysUntilDeletion={(image) => {
        if (!image.expiration_date) return 0;
        const now = new Date();
        const expiry = new Date(image.expiration_date);
        const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
        return Math.max(0, daysLeft);
      }}
      emptyTitle="No expiring images"
      emptyDescription="Images with expiration dates will appear here"
    />
  {/if}
</div>

<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Permanently Delete Image?"
  message="This will immediately and permanently delete the image from storage. This action cannot be undone and the image cannot be restored."
  confirmLabel="Permanently Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmPermanentDelete}
  onCancel={cancelDelete}
/>
