<script lang="ts">
  import { Image } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import ImageGrid from './ImageGrid.svelte';
  import ImageSearchSortHead from './ImageSearchSortHead.svelte';
  import TopImagesTable from '../charts/TopImagesTable.svelte';
  import EmptyState from '../ui/EmptyState.svelte';
  import { getImageStatsBatch, listImages } from '$lib/api/client';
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
  let imageStats = $state<Map<string, ImageStatsResource>>(new Map());
  let loadingStats = $state(false);

  $effect(() => {
    if (fixedAlbum) {
      selectedAlbum = fixedAlbum;
    }
  });

  const currentImages = $derived(searchMode ? searchResults : images);

  const tagFilteredImages = $derived.by(() => {
    if (selectedTags.length === 0) return currentImages;
    return currentImages.filter((img) => selectedTags.every((tag) => img.tags.includes(tag)));
  });

  const sortedImages = $derived.by(() => {
    if (sortMode === 'recent') return tagFilteredImages;
    return tagFilteredImages.slice().sort((a, b) => {
      const aStats = imageStats.get(a.id);
      const bStats = imageStats.get(b.id);
      return (bStats?.requests.total_count || 0) - (aStats?.requests.total_count || 0);
    });
  });

  const imageRows = $derived.by(() => {
    return sortedImages.map((img) => {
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
        requestsByDay: stats?.requests.by_day?.map((d) => ({ date: d.date, value: d.count })) || [],
        variantBreakdown: stats?.requests.by_variant || {},
        countryBreakdown: stats?.requests.by_country || {},
        statsLoaded: hasStats,
        statsLoading: isLoading,
      };
    });
  });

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

  async function loadImageStats() {
    if (loadingStats || currentImages.length === 0) return;

    loadingStats = true;
    try {
      const imageIds = currentImages.slice(0, 100).map((img) => img.id);
      const stats = await getImageStatsBatch(imageIds, 30);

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

  $effect(() => {
    if (
      (viewMode === 'table' || sortMode === 'top') &&
      imageStats.size === 0 &&
      images.length > 0
    ) {
      loadImageStats();
    }
  });

  function handleDataChange(imageId?: string, isFavourited?: boolean) {
    onDataChange?.(imageId, isFavourited);
  }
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

  {#if images.length === 0}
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
  {:else if viewMode === 'grid'}
    <ImageGrid images={sortedImages} {tagsMap} {showAlbumBadge} onDataChange={handleDataChange} />
  {:else}
    <TopImagesTable
      data={imageRows}
      albumMode={!!fixedAlbum}
      albumSlug={fixedAlbum}
      showHeader={true}
      disableInternalPagination={true}
      disableInternalSorting={true}
      hideSearch={true}
    />
  {/if}
</div>
