<script lang="ts">
  import { Image } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import ImageGrid from './ImageGrid.svelte';
  import ImageSearchSortHead from './ImageSearchSortHead.svelte';
  import ImageDetailsList from './ImageDetailsList.svelte';
  import type { ImageWithStats, SortKey, SortDirection } from './ImageDetailsList.svelte';
  import BulkActionsToolbar from './BulkActionsToolbar.svelte';
  import EmptyState from '../ui/EmptyState.svelte';
  import ContextMenu from '../ui/ContextMenu.svelte';
  import { createSelectionManager } from '$lib/utils/selection.svelte';
  import { getImageStatsBatch, listImages } from '$lib/api/client';
  import { getImageContextMenuItems } from '$lib/utils/image-context-menu';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import type {
    ImageResource,
    AlbumResource,
    TagResource,
    ImageStatsResource,
  } from '$shared/types';

  /* eslint-disable prefer-const */
  let {
    images = $bindable([]),
    searchMode = $bindable(false),
    selectedAlbum = $bindable(''),
    tags = [],
    albums = [],
    fixedAlbum,
    fixedTag,
    fixedFavourites = false,
    showAlbumFilter = false,
    showAlbumBadge = false,
    emptyStateTitle = 'No images found',
    emptyStateDescription = 'Upload your first image to get started',
    emptyStateIcon = Image,
    onDataChange,
  }: {
    images?: ImageResource[];
    searchMode?: boolean;
    selectedAlbum?: string;
    tags?: TagResource[];
    albums?: AlbumResource[];
    fixedAlbum?: string;
    fixedTag?: string;
    fixedFavourites?: boolean;
    showAlbumFilter?: boolean;
    showAlbumBadge?: boolean;
    emptyStateTitle?: string;
    emptyStateDescription?: string;
    emptyStateIcon?: ComponentType;
    onDataChange?: (imageId?: string, isFavourited?: boolean) => void;
  } = $props();
  /* eslint-enable prefer-const */

  let searchQuery = $state('');
  let searching = $state(false);
  let searchResults = $state<ImageResource[]>([]);
  let viewMode = $state<'grid' | 'table'>('grid');
  let sortMode = $state<'recent' | 'top'>('recent');
  let selectedTags = $state<string[]>([]);

  // Top sort state (fetched from API sorted by requests)
  let topImages = $state<ImageResource[]>([]);
  let loadingTop = $state(false);

  // Stats for details view
  let imageStats = $state<Map<string, ImageStatsResource>>(new Map());
  let loadingStats = $state(false);
  let loadingFullStats = $state(false);
  let fullStatsLoaded = $state(false);
  let showFullStats = $state(false);

  // Detail view sorting — sync default with sort mode
  let detailSortKey = $state<SortKey>('createdAt');
  let detailSortDirection = $state<SortDirection>('desc');

  $effect(() => {
    detailSortKey = sortMode === 'top' ? 'totalRequests' : 'createdAt';
    detailSortDirection = 'desc';
  });

  // Context menu state
  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let selectedImageForMenu = $state<ImageResource | null>(null);

  $effect(() => {
    if (fixedAlbum) {
      selectedAlbum = fixedAlbum;
    }
  });

  const currentImages = $derived(
    searchMode ? searchResults : sortMode === 'top' ? topImages : images
  );

  const tagFilteredImages = $derived.by(() => {
    if (selectedTags.length === 0) return currentImages;
    return currentImages.filter((img) => selectedTags.every((tag) => img.tags.includes(tag)));
  });

  // No client-side re-sorting needed — API handles sort order
  const sortedImages = $derived(tagFilteredImages);

  // Multi-select for details view (disabled when full stats shown)
  const detailSelection = createSelectionManager(() => sortedImages);
  const detailSelectable = $derived(viewMode === 'table' && !showFullStats);

  function buildRow(img: ImageResource): ImageWithStats {
    const stats = imageStats.get(img.id);
    return {
      imageId: img.id,
      owner: img.owner,
      album: img.album,
      filename: img.filename,
      tags: img.tags,
      createdAt: img.created_at,
      sizeBytes: img.info.size_bytes,
      totalRequests: stats?.requests.total_count || 0,
      totalBandwidth: stats?.bandwidth.total_bytes || 0,
      requestsByDay: stats?.requests.by_day?.map((d) => ({ date: d.date, value: d.count })) || [],
      variantBreakdown: stats?.requests.by_variant || {},
      countryBreakdown: stats?.requests.by_country || {},
      statsLoaded: !!stats,
      statsLoading: !stats && loadingStats,
    };
  }

  const detailRows = $derived.by((): ImageWithStats[] => {
    if (viewMode !== 'table') return [];
    const rows = sortedImages.map(buildRow);

    const dir = detailSortDirection === 'asc' ? 1 : -1;
    return rows.slice().sort((a, b) => {
      switch (detailSortKey) {
        case 'filename':
          return dir * a.filename.localeCompare(b.filename);
        case 'totalRequests':
          return dir * (a.totalRequests - b.totalRequests);
        case 'totalBandwidth':
          return dir * (a.totalBandwidth - b.totalBandwidth);
        case 'sizeBytes':
          return dir * ((a.sizeBytes || 0) - (b.sizeBytes || 0));
        case 'createdAt':
          return dir * (a.createdAt || '').localeCompare(b.createdAt || '');
        default:
          return 0;
      }
    });
  });

  const detailColumns = $derived(
    showFullStats
      ? { showStats: true, showTrend: true, showVariants: true, showInfo: false }
      : { showStats: true, showTrend: false, showVariants: false, showInfo: true }
  );

  function handleDetailSort(key: SortKey) {
    if (detailSortKey === key) {
      detailSortDirection = detailSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      detailSortKey = key;
      detailSortDirection = 'desc';
    }
  }

  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  async function handleSearch() {
    const query = searchQuery.trim();
    if (!query) return;

    searching = true;
    searchMode = true;
    try {
      const response = await listImages({
        search: query,
        album: fixedAlbum || selectedAlbum || undefined,
        tag: fixedTag || undefined,
        limit: PAGINATION.MAX_LIMIT,
      });
      searchResults = response.data;
    } catch (err) {
      handleError(err, { operation: 'Search images' });
      toast.fromError(err);
    } finally {
      searching = false;
    }
  }

  function clearSearch() {
    searchQuery = '';
    searchMode = false;
    searchResults = [];
  }

  // Fetch images sorted by requests from the API
  async function loadTopImages() {
    if (loadingTop) return;
    loadingTop = true;
    try {
      const response = await listImages({
        sort: 'requests',
        album: fixedAlbum || selectedAlbum || undefined,
        tag: fixedTag || undefined,
        is_favourited: fixedFavourites || undefined,
        limit: PAGINATION.MAX_LIMIT,
      });
      topImages = response.data;
    } catch (err) {
      handleError(err, { operation: 'Load top images' });
    } finally {
      loadingTop = false;
    }
  }

  // Re-fetch top images when sort mode or filters change
  // Build a key from filter values — when it changes, re-fetch
  const topFilterKey = $derived(
    `${sortMode}:${fixedAlbum || ''}:${fixedTag || ''}:${selectedAlbum || ''}`
  );
  let lastTopFilterKey = $state('');

  $effect(() => {
    if (sortMode === 'top' && !searchMode && topFilterKey !== lastTopFilterKey) {
      lastTopFilterKey = topFilterKey;
      topImages = [];
      loadTopImages();
    }
  });

  async function loadSummaryStats() {
    if (loadingStats || currentImages.length === 0) return;

    loadingStats = true;
    try {
      const imageIds = currentImages.slice(0, 100).map((img) => img.id);
      const stats = await getImageStatsBatch(imageIds, 30, 0, { fields: 'summary' });

      const newStatsMap = new Map(imageStats);
      for (const stat of stats) {
        newStatsMap.set(stat.image_id, stat);
      }
      imageStats = newStatsMap;
    } catch (err) {
      handleError(err, { operation: 'Load image stats' });
    } finally {
      loadingStats = false;
    }
  }

  async function loadFullStats() {
    if (loadingFullStats || fullStatsLoaded || currentImages.length === 0) return;

    loadingFullStats = true;
    try {
      const imageIds = currentImages.slice(0, 100).map((img) => img.id);
      const stats = await getImageStatsBatch(imageIds, 30);

      const newStatsMap = new Map(imageStats);
      for (const stat of stats) {
        newStatsMap.set(stat.image_id, stat);
      }
      imageStats = newStatsMap;
      fullStatsLoaded = true;
    } catch (err) {
      handleError(err, { operation: 'Load full image stats' });
    } finally {
      loadingFullStats = false;
    }
  }

  // Load summary stats when entering table view (for request/bandwidth columns)
  $effect(() => {
    if (viewMode === 'table' && imageStats.size === 0 && currentImages.length > 0) {
      loadSummaryStats();
    }
  });

  // Load full stats on demand when toggle is enabled
  $effect(() => {
    if (showFullStats && !fullStatsLoaded && !loadingFullStats) {
      loadFullStats();
    }
    // Clear selection when full stats toggled on (checkboxes hidden)
    if (showFullStats && detailSelection.selectedIds.size > 0) {
      detailSelection.clearSelection();
    }
  });

  function handleDataChange(imageId?: string, isFavourited?: boolean) {
    onDataChange?.(imageId, isFavourited);
  }

  function handleRowContextMenu(e: MouseEvent) {
    const row = (e.target as HTMLElement).closest('tr');
    if (!row) return;
    const imageId = row.dataset.imageId;
    if (!imageId) return;

    const image = sortedImages.find((img) => img.id === imageId);
    if (!image) return;

    e.preventDefault();
    selectedImageForMenu = image;
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  const contextMenuItems = $derived(
    selectedImageForMenu ? getImageContextMenuItems({ image: selectedImageForMenu }) : []
  );
</script>

<div class="space-y-6">
  <ImageSearchSortHead
    bind:searchQuery
    bind:searchMode
    bind:sortMode
    bind:viewMode
    bind:selectedTags
    bind:selectedAlbum
    availableTags={tags}
    availableAlbums={albums}
    {searching}
    onSearch={handleSearch}
    onClearSearch={clearSearch}
    onAlbumChange={onDataChange}
    {showAlbumFilter}
  />

  {#if images.length === 0 && sortMode === 'recent'}
    <EmptyState
      icon={emptyStateIcon}
      title={emptyStateTitle}
      description={emptyStateDescription}
      actionText="Upload Image"
      actionHref="/app/upload{fixedAlbum || selectedAlbum
        ? `?album=${fixedAlbum || selectedAlbum}`
        : fixedTag
          ? `?tag=${encodeURIComponent(fixedTag)}`
          : ''}"
      showCard={true}
    />
  {:else if loadingTop && sortMode === 'top'}
    <div class="flex items-center justify-center py-12">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>
  {:else if viewMode === 'grid'}
    <ImageGrid images={sortedImages} {tagsMap} {showAlbumBadge} onDataChange={handleDataChange} />
  {:else}
    {#if imageStats.size > 0}
      <div class="flex justify-end">
        <label class="label cursor-pointer gap-2 text-sm">
          <span class="text-base-content/60">Full stats</span>
          <input
            type="checkbox"
            class="toggle toggle-sm toggle-primary"
            bind:checked={showFullStats}
          />
        </label>
      </div>
    {/if}

    {#if detailSelectable && detailSelection.selectedIds.size > 0}
      <BulkActionsToolbar
        selectedImages={detailSelection.selectedItems}
        {tagsMap}
        onDataChange={handleDataChange}
        onClearSelection={detailSelection.clearSelection}
        onSelectAll={detailSelection.selectAll}
        totalCount={sortedImages.length}
      />
    {/if}

    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div oncontextmenu={handleRowContextMenu}>
      <ImageDetailsList
        images={detailRows}
        columns={detailColumns}
        sortKey={detailSortKey}
        sortDirection={detailSortDirection}
        onSort={handleDetailSort}
        loading={loadingStats && imageStats.size === 0}
        selectedIds={detailSelectable ? detailSelection.selectedIds : undefined}
        rangePreviewIds={detailSelectable ? detailSelection.rangePreview : undefined}
        onToggleSelection={detailSelectable ? detailSelection.toggleSelection : undefined}
        onHover={detailSelectable ? detailSelection.updateRangePreview : undefined}
      />
    </div>
  {/if}
</div>

<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>
