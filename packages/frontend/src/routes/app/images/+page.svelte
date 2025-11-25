<script lang="ts">
  import { onMount } from 'svelte';
  // import { page } from '$app/stores';
  // import { goto } from '$app/navigation';
  import { Search } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import { listImages, listAlbums, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import type { ImageResource, AlbumResource, TagResource } from '$shared/types';

  let loading = $state(true);
  let loadingMore = $state(false);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let albums = $state<AlbumResource[]>([]);
  let tags = $state<TagResource[]>([]);
  let filterAlbum = $state('');
  let filterTag = $state('');
  let searchQuery = $state('');
  const _showEditModal = $state(false);
  const _showDeleteDialog = $state(false);
  const _editingAlbum = $state({ slug: '', title: '', description: '' });
  const _updating = $state(false);

  onMount(async () => {
    await Promise.all([loadImages(), loadFilters()]);
  });

  async function loadImages(append = false) {
    if (append) {
      // Check memory limits before loading more
      const warning = getMemoryWarning(images.length);
      if (warning && images.length >= MAX_ITEMS_IN_MEMORY * 0.9) {
        toast.warn(warning);
      }

      if (images.length >= MAX_ITEMS_IN_MEMORY) {
        toast.warn(`Maximum of ${MAX_ITEMS_IN_MEMORY} images loaded. Use filters to narrow results.`);
        return;
      }

      loadingMore = true;
    } else {
      loading = true;
      images = [];
      nextCursor = null;
    }

    try {
      const params: Record<string, string | number> = { limit: PAGINATION.DEFAULT_LIMIT };
      if (filterAlbum) params.album = filterAlbum;
      if (filterTag) params.tag = filterTag;
      if (append && nextCursor) params.cursor = nextCursor;

      const response = await listImages(params);

      if (append) {
        const newImages = [...images, ...response.data];
        const { items: limitedImages, limitReached } = enforceMemoryLimit(newImages, MAX_ITEMS_IN_MEMORY, false);
        images = limitedImages;
        nextCursor = limitReached ? null : response.next_cursor;

        if (limitReached) {
          toast.warn(`Displaying last ${MAX_ITEMS_IN_MEMORY} images. Use filters to narrow results.`);
        }
      } else {
        images = response.data;
        nextCursor = response.next_cursor;
      }
    } catch (err) {
      handleError(err, {
        operation: 'Load images',
        component: 'ImagesPage',
      });
      toast.fromError(err);
    } finally {
      loading = false;
      loadingMore = false;
    }
  }

  function handleLoadMore() {
    loadImages(true);
  }

  async function loadFilters() {
    try {
      const [albumsRes, tagsRes] = await Promise.all([listAlbums(), listTags()]);
      albums = albumsRes.data;
      tags = tagsRes.data;
    } catch (err) {
      handleError(err, {
        operation: 'Load filters',
        component: 'ImagesPage',
      });
      // Don't show toast for filter loading failures - it's not critical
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
  <title>Images - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">Images</h1>
    <a href="/app/upload" class="btn btn-primary">Upload Image</a>
  </div>

  <!-- Filters -->
  <div class="grid gap-4 md:grid-cols-3">
    <label class="input input-bordered flex items-center gap-2">
      <Search class="w-5 h-5 opacity-70" />
      <input type="text" bind:value={searchQuery} placeholder="Search images..." class="grow" />
    </label>

    <select bind:value={filterAlbum} onchange={() => loadImages()} class="select select-bordered">
      <option value="">All Albums</option>
      {#each albums as album}
        <option value={album.album}>{album.title}</option>
      {/each}
    </select>

    <select bind:value={filterTag} onchange={() => loadImages()} class="select select-bordered">
      <option value="">All Tags</option>
      {#each tags as tag (tag.tag)}
        <option value={tag.tag}>{tag.tag}</option>
      {/each}
    </select>
  </div>

  <!-- Images Grid -->
  <ImageGrid
    images={filteredImages}
    {loading}
    {tagsMap}
    showAlbumBadge={true}
    onDataChange={loadImages}
  />

  <!-- Pagination -->
  {#if !searchQuery}
    <Pagination
      hasMore={!!nextCursor}
      loading={loadingMore}
      onLoadMore={handleLoadMore}
      totalShown={images.length}
    />
  {/if}
</div>
