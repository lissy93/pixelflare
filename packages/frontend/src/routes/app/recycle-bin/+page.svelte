<script lang="ts">
  import { onMount } from 'svelte';
  import { Search, Trash2 } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import { listImages, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import type { ImageResource, TagResource } from '$shared/types';

  let loading = $state(true);
  let loadingMore = $state(false);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let tags = $state<TagResource[]>([]);
  let searchQuery = $state('');

  onMount(async () => {
    await Promise.all([loadDeletedImages(), loadTags()]);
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
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: append && nextCursor ? nextCursor : undefined,
        include_deleted: true,
      });

      // Filter to only show deleted images and sort by most recently deleted first
      const deletedImages = response.data
        .filter((img) => img.status.deleted_at !== null)
        .sort((a, b) => {
          if (!a.status.deleted_at || !b.status.deleted_at) return 0;
          return new Date(b.status.deleted_at).getTime() - new Date(a.status.deleted_at).getTime();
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

  const filteredImages = $derived(
    searchQuery
      ? images.filter((img) => img.filename.toLowerCase().includes(searchQuery.toLowerCase()))
      : images
  );
</script>

<svelte:head>
  <title>Recycle Bin - PixelFlare CDN</title>
</svelte:head>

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

  <!-- Info Alert -->
  <div class="alert alert-info">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      class="stroke-current shrink-0 w-6 h-6"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      ></path>
    </svg>
    <span>Deleted images can be restored by right-clicking and selecting "Restore".</span>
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

  <!-- Images Grid -->
  {#if !loading && images.length === 0}
    <div class="text-center py-12">
      <Trash2 class="w-16 h-16 mx-auto opacity-30 mb-4" />
      <p class="text-lg opacity-70">No deleted images</p>
      <p class="text-sm opacity-50 mt-2">Deleted images will appear here</p>
    </div>
  {:else}
    <ImageGrid images={filteredImages} {loading} {tagsMap} showAlbumBadge={true} />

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
</div>
