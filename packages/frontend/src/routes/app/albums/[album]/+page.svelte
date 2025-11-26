<script lang="ts">
  import { EllipsisVertical, Pencil, Trash2, Upload } from 'lucide-svelte';
  import { goto, invalidate } from '$app/navigation';
  import { onMount, untrack } from 'svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import ImageSearchSortHead from '$lib/components/images/ImageSearchSortHead.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import TopImagesTable from '$lib/components/charts/TopImagesTable.svelte';
  import { updateAlbum, deleteAlbum, listTags, listImages, getImageStatsBatch } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import type { AlbumResource, TagResource, ImageStatsResource } from '$shared/types';

  const DEFAULT_ALBUM = 'images';

  const { data } = $props();

  let album = $state<AlbumResource>(data.album);
  let images = $state(data.images);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let tags = $state<TagResource[]>([]);
  let showEditModal = $state(false);
  let showDeleteDialog = $state(false);
  let editingAlbum = $state({ title: '', description: '' });
  let updating = $state(false);
  let deleting = $state(false);
  let viewMode = $state<'grid' | 'table'>('grid');
  let sortMode = $state<'recent' | 'top'>('recent');
  let imageStats = $state<Map<string, ImageStatsResource>>(new Map());
  let loadingStats = $state(false);
  let searchQuery = $state('');
  let searchMode = $state(false);
  let searchResults = $state<typeof images>([]);
  let searching = $state(false);
  let selectedTags = $state<string[]>([]);
  let prefetchTriggered = $state(false);

  const isDefaultAlbum = $derived(album.album === DEFAULT_ALBUM);

  // Current data source: search results or regular images
  const currentImages = $derived(searchMode ? searchResults : images);

  // Filter by selected tags (AND logic - must have ALL selected tags)
  const tagFilteredImages = $derived.by(() => {
    if (selectedTags.length === 0) {
      return currentImages;
    }
    return currentImages.filter(img =>
      selectedTags.every(tag => img.tags.includes(tag))
    );
  });

  // Sorted images based on sort mode
  const sortedImages = $derived.by(() => {
    if (sortMode === 'recent') {
      return tagFilteredImages;
    }

    // Sort by top (most hits)
    return [...tagFilteredImages].sort((a, b) => {
      const aStats = imageStats.get(a.id);
      const bStats = imageStats.get(b.id);
      const aRequests = aStats?.requests.total_count || 0;
      const bRequests = bStats?.requests.total_count || 0;
      return bRequests - aRequests; // Descending order
    });
  });

  // Convert images to ImageRow format for TopImagesTable
  const imageRows = $derived.by(() => {
    const rows = sortedImages.map(img => {
      const stats = imageStats.get(img.id);
      const hasStats = !!stats;
      const needsStats = viewMode === 'table' || sortMode === 'top';
      const isLoading = needsStats && !hasStats;
      return {
        imageId: img.id,
        owner: img.owner,
        album: img.album,
        filename: img.filename,
        tags: img.tags,
        totalRequests: stats?.requests.total_count || 0,
        totalBandwidth: stats?.bandwidth.total_bytes || 0,
        requestsByDay: stats?.requests.by_day?.map(d => ({ date: d.date, value: d.count })) || [],
        variantBreakdown: stats?.requests.by_variant || {},
        countryBreakdown: stats?.requests.by_country || {},
        statsLoaded: hasStats,
        statsLoading: isLoading,
      };
    });
    return rows;
  });

  // Create a performant tags map for O(1) color lookups
  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  // Sync data when it changes
  $effect(() => {
    album = data.album;
    images = data.images;
    nextCursor = data.nextCursor;
  });

  onMount(() => {
    // Load tags async (fire and forget)
    (async () => {
      try {
        const tagsRes = await listTags();
        tags = tagsRes.data;
      } catch (err) {
        handleError(err, {
          operation: 'Load tags',
          component: 'AlbumPage',
        });
      }
    })();

    // Smart prefetch to load next page when user gets close to the end
    const handleScroll = () => {
      // Skip prefetch if already loading, no next page, in search or user already triggered
      if (loadingMore || !nextCursor || searchMode || prefetchTriggered) {
        return;
      }

      // Calculate scroll position
      const scrollTop = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Trigger when user has scrolled 85% of the page
      const scrollPercentage = (scrollTop + windowHeight) / documentHeight;
      if (scrollPercentage > 0.85) {
        prefetchTriggered = true;
        handleLoadMore();
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  });

  // Reset prefetch trigger when new images are loaded
  $effect(() => {
    images;
    prefetchTriggered = false;
  });

  async function handleSearch() {
    const query = searchQuery.trim();
    if (!query) {
      clearSearch();
      return;
    }

    searching = true;
    searchMode = true;

    try {
      const response = await listImages({
        search: query,
        album: album.album,
        limit: 50, // Reasonable limit for search results
      });

      searchResults = response.data;
    } catch (err) {
      handleError(err, {
        operation: 'Search images',
        component: 'AlbumPage',
      });
      toast.fromError(err);
      searchResults = [];
    } finally {
      searching = false;
    }
  }

  function clearSearch() {
    searchMode = false;
    searchQuery = '';
    searchResults = [];
  }

  async function loadImageStats() {
    if (loadingStats || currentImages.length === 0) {
      return;
    }

    loadingStats = true;
    try {
      const imageIds = currentImages.map(img => img.id);
      const stats = await getImageStatsBatch(imageIds, 30, 0);

      // Convert array to Map for O(1) lookups
      const statsMap = new Map<string, ImageStatsResource>();
      for (const stat of stats) {
        statsMap.set(stat.image_id, stat);
      }
      imageStats = statsMap;
    } catch (err) {
      handleError(err, {
        operation: 'Load image stats',
        component: 'AlbumPage',
      });
      // Don't show toast - table will show zeros
    } finally {
      loadingStats = false;
    }
  }

  // Load stats when switching to table view or top sort mode
  $effect(() => {
    if ((viewMode === 'table' || sortMode === 'top') && imageStats.size === 0 && images.length > 0) {
      loadImageStats();
    }
  });

  async function handleDataChange() {
    await invalidate(() => true);
  }

  async function handleLoadMore() {
    if (loadingMore || !nextCursor) return;

    // Check if we're approaching memory limit
    const warning = getMemoryWarning(images.length);
    if (warning && images.length >= MAX_ITEMS_IN_MEMORY * 0.9) {
      toast.warn(warning);
    }

    // Prevent loading if at limit
    if (images.length >= MAX_ITEMS_IN_MEMORY) {
      toast.warn(`Maximum of ${MAX_ITEMS_IN_MEMORY} images loaded. Use filters or search to find specific images.`);
      return;
    }

    loadingMore = true;
    try {
      const response = await listImages({
        album: album.album,
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: nextCursor,
      });

      const newImages = [...images, ...response.data];
      const { items: limitedImages, limitReached } = enforceMemoryLimit(newImages, MAX_ITEMS_IN_MEMORY, false);

      images = limitedImages;
      nextCursor = limitReached ? null : response.next_cursor;

      if (limitReached) {
        toast.warn(`Displaying last ${MAX_ITEMS_IN_MEMORY} images. Use filters to narrow results.`);
      }
    } catch (err) {
      handleError(err, {
        operation: 'Load more images',
        component: 'AlbumPage',
      });
      toast.fromError(err);
    } finally {
      loadingMore = false;
    }
  }

  function openEditModal() {
    editingAlbum = {
      title: album.title,
      description: album.description || '',
    };
    showEditModal = true;
  }

  function openDeleteDialog() {
    showDeleteDialog = true;
  }

  async function handleUpdate() {
    if (updating) return;

    updating = true;

    try {
      const updatedAlbum = await updateAlbum(album.album, {
        title: editingAlbum.title,
        description: editingAlbum.description || undefined,
      });

      // Update local state immediately
      album = updatedAlbum;

      showEditModal = false;
      toast.success('Album updated successfully');

      // Reload data from server to ensure consistency
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Update album',
        component: 'AlbumPage',
      });
      toast.fromError(err);
    } finally {
      updating = false;
    }
  }

  async function handleDelete() {
    if (deleting) return;

    deleting = true;

    try {
      await deleteAlbum(album.album);
      toast.success('Album deleted successfully');
      await goto('/app/albums');
    } catch (err) {
      handleError(err, {
        operation: 'Delete album',
        component: 'AlbumPage',
      });
      toast.fromError(err);
      deleting = false;
    }
  }
</script>

<svelte:head>
  <title>{album.title} - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-start justify-between gap-4">
    <div class="flex-1 min-w-0">
      <h1 class="text-3xl font-bold truncate">
        {album.title}
      </h1>
      {#if album.description}
        <p class="text-base-content/70 mt-2">{album.description}</p>
      {/if}
      <p class="text-sm text-base-content/60 mt-2">
        {album.count}
        {album.count === 1 ? 'image' : 'images'}
      </p>
    </div>

    <div class="flex items-center gap-2">
      <a href="/app/upload?album={album.album}" class="btn btn-primary">
        <Upload class="w-4 h-4" />
        Upload Image
      </a>

      <!-- Dropdown Menu -->
      <div class="dropdown dropdown-end">
        <button tabindex="0" class="btn btn-square">
          <EllipsisVertical class="w-5 h-5" />
        </button>
        <ul class="dropdown-content menu bg-base-200 rounded-box z-[1] w-52 p-2 shadow-lg">
          <li>
            <button onclick={openEditModal}>
              <Pencil class="w-4 h-4" />
              Edit Album
            </button>
          </li>
          <li
            class="tooltip tooltip-left"
            data-tip={isDefaultAlbum ? 'Cannot delete default album' : ''}
          >
            <button
              onclick={openDeleteDialog}
              class="text-error"
              class:opacity-50={isDefaultAlbum}
              class:cursor-not-allowed={isDefaultAlbum}
              disabled={isDefaultAlbum}
            >
              <Trash2 class="w-4 h-4" />
              Delete Album
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>

  <!-- Search and View Controls -->
  {#if images.length > 0}
    <ImageSearchSortHead
      bind:searchQuery
      bind:searchMode
      bind:sortMode
      bind:viewMode
      bind:selectedTags
      availableTags={tags}
      {searching}
      onSearch={handleSearch}
      onClearSearch={clearSearch}
    />
  {/if}

  {#if viewMode === 'grid'}
    <!-- Images Grid -->
    <ImageGrid
      images={sortedImages}
      {tagsMap}
      emptyTitle="No images in this album"
      emptyDescription="Upload your first image to this album"
      emptyActionText="Upload Image"
      emptyActionHref="/app/upload?album={album.album}"
      onDataChange={handleDataChange}
    />
  {:else}
    <!-- Images Table -->
    <TopImagesTable
      data={imageRows}
      albumMode={true}
      albumSlug={album.album}
      showHeader={true}
      disableInternalPagination={true}
      disableInternalSorting={true}
      hideSearch={true}
    />
  {/if}

  <!-- Pagination (shared by both views) -->
  {#if images.length > 0}
    <Pagination
      hasMore={!!nextCursor}
      loading={loadingMore}
      onLoadMore={handleLoadMore}
      totalShown={images.length}
    />
  {/if}
</div>

<!-- Edit Modal -->
<dialog class="modal" class:modal-open={showEditModal}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">Edit Album</h3>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleUpdate();
      }}
      class="space-y-4"
    >
      <div class="form-control w-full">
        <label for="title" class="label">
          <span class="label-text font-medium">Title</span>
        </label>
        <input
          id="title"
          type="text"
          bind:value={editingAlbum.title}
          placeholder="My Album"
          disabled={updating}
          class="input input-bordered w-full
                 focus:input-primary focus:outline-none transition-colors duration-200"
          required
        />
      </div>

      <div class="form-control w-full">
        <label for="description" class="label">
          <span class="label-text font-medium">Description (optional)</span>
        </label>
        <textarea
          id="description"
          bind:value={editingAlbum.description}
          rows="3"
          disabled={updating}
          class="textarea textarea-bordered w-full resize-none
                 focus:textarea-primary focus:outline-none transition-colors duration-200"
        ></textarea>
      </div>

      <div class="modal-action">
        <button
          type="button"
          class="btn btn-ghost min-w-24"
          onclick={() => (showEditModal = false)}
          disabled={updating}
        >
          Cancel
        </button>
        <button type="submit" class="btn btn-primary min-w-24" disabled={updating}>
          {#if updating}
            <span class="loading loading-spinner loading-sm"></span>
          {/if}
          Save
        </button>
      </div>
    </form>
  </div>
  <form method="dialog" class="modal-backdrop">
    <button onclick={() => (showEditModal = false)}>close</button>
  </form>
</dialog>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Album"
  message="Are you sure you want to delete this album?"
  confirmLabel="Delete"
  variant="danger"
  warningMessage="{album.count} {album.count === 1
    ? 'image'
    : 'images'} will be marked for deletion. This operation cannot be undone."
  onConfirm={handleDelete}
  onCancel={() => (showDeleteDialog = false)}
/>
