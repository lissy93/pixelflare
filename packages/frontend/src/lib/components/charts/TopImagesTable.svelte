<script lang="ts">
  /**
   * TopImagesTable Component
   *
   * Orchestration wrapper for stats pages: adds search, sorting, pagination,
   * and lazy stats loading around the ImageDetailsList renderer.
   */

  import { Image as ImageIcon, Compass, ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { PAGINATION } from '@pixflare/config';
  import { getImageStatsBatch, getImagesBatch, listImages } from '$lib/api/client';
  import { requestManager } from '$lib/utils/request-utils';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import ImageDetailsList from '$lib/components/images/ImageDetailsList.svelte';
  import type {
    ImageRow,
    ImageWithStats,
    SortKey,
  } from '$lib/components/images/ImageDetailsList.svelte';
  import ContextMenu from '$lib/components/ui/ContextMenu.svelte';
  import { getImageContextMenuItems } from '$lib/utils/image-context-menu';
  import type { ImageResource, ImageStatsResource } from '$shared/types';

  const {
    data,
    loading = false,
    days = 30,
    showHeader = false,
    pageSize = PAGINATION.DEFAULT_LIMIT,
    searchLimit = 25,
    statsLoadDelay = 100,
    topCountries = 5,
    maxVisibleTags = 3,
    title,
  }: {
    data: ImageRow[];
    loading?: boolean;
    days?: number;
    showHeader?: boolean;
    pageSize?: number;
    searchLimit?: number;
    statsLoadDelay?: number;
    topCountries?: number;
    maxVisibleTags?: number;
    title?: string;
  } = $props();

  let sortKey = $state<SortKey>('totalRequests');
  let sortDirection = $state<'asc' | 'desc'>('desc');
  let searchQuery = $state('');
  let searchMode = $state(false);
  let searchResults = $state<ImageWithStats[]>([]);
  let searching = $state(false);
  let imagesWithStats = $state<Map<string, ImageWithStats>>(new Map());
  let currentPage = $state(1);
  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let selectedImageForMenu = $state<ImageResource | null>(null);

  const currentDataSource = $derived.by(() => {
    const source = searchMode ? searchResults : data;
    return source.map((img) => {
      const cached = imagesWithStats.get(img.imageId);
      return cached || { ...img, statsLoading: false, statsLoaded: false };
    });
  });

  const sortedData = $derived.by(() => {
    return [...currentDataSource].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal as string)
          : (bVal as string).localeCompare(aVal);
      }
      return sortDirection === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });
  });

  const totalPages = $derived(Math.ceil(sortedData.length / pageSize));
  const paginatedData = $derived(
    sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  );

  async function handleSearch() {
    const query = searchQuery.trim();
    if (!query) {
      clearSearch();
      return;
    }
    searching = true;
    searchMode = true;
    currentPage = 1;
    try {
      const response = await listImages({ search: query, limit: searchLimit, sort: 'relevance' });
      searchResults = response.data.map((img) => ({
        imageId: img.id,
        owner: img.owner,
        album: img.album,
        filename: img.filename,
        tags: img.tags,
        totalRequests: 0,
        totalBandwidth: 0,
        requestsByDay: [],
        variantBreakdown: {},
        countryBreakdown: {},
        statsLoading: false,
        statsLoaded: false,
      }));
    } catch (err) {
      handleWarn(err, { operation: 'search images', component: 'TopImagesTable' });
      searchResults = [];
    } finally {
      searching = false;
    }
  }

  function clearSearch() {
    searchMode = false;
    searchQuery = '';
    searchResults = [];
    currentPage = 1;
  }

  // Lazy batch stats loading for visible items
  $effect(() => {
    const items = paginatedData;
    if (items.length === 0) return;

    const itemsNeedingStats = items.filter((item) => !item.statsLoading && !item.statsLoaded);
    if (itemsNeedingStats.length === 0) return;

    const timeoutId = setTimeout(async () => {
      for (const item of itemsNeedingStats) {
        imagesWithStats.set(item.imageId, { ...item, statsLoading: true });
      }
      imagesWithStats = new Map(imagesWithStats);

      try {
        const imageIds = itemsNeedingStats.map((item) => item.imageId);

        // Only fetch image details if items lack tags (e.g. from flow data)
        const needsImageData = itemsNeedingStats.some((item) => item.tags.length === 0);
        const [statsArray, imagesArray] = await Promise.all([
          requestManager.batchRequest(imageIds, (ids) => getImageStatsBatch(ids, days), {
            skipCache: false,
          }),
          needsImageData
            ? requestManager.batchRequest(imageIds, (ids) => getImagesBatch(ids), {
                skipCache: false,
              })
            : Promise.resolve(null),
        ]);

        const statsMap = new Map<string, ImageStatsResource>(
          statsArray.map((s) => [s.image_id, s])
        );
        const imagesMap = new Map<string, ImageResource>(
          (imagesArray || []).map((img) => [img.id, img])
        );

        for (const item of itemsNeedingStats) {
          const stats = statsMap.get(item.imageId);
          const image = imagesMap.get(item.imageId);

          if (!stats) {
            imagesWithStats.set(item.imageId, { ...item, statsLoading: false, statsLoaded: true });
            continue;
          }

          imagesWithStats.set(item.imageId, {
            ...item,
            tags: image?.tags || item.tags,
            totalRequests: stats.requests.total_count,
            totalBandwidth: stats.bandwidth.total_bytes,
            variantBreakdown: stats.requests.by_variant,
            countryBreakdown: stats.requests.by_country || {},
            requestsByDay:
              stats.requests.by_day?.map((d) => ({ date: d.date, value: d.count })) || [],
            statsLoading: false,
            statsLoaded: true,
          });
        }
        imagesWithStats = new Map(imagesWithStats);
      } catch (err) {
        handleWarn(err, { operation: 'fetch batch stats', component: 'TopImagesTable' });
        for (const item of itemsNeedingStats) {
          imagesWithStats.set(item.imageId, { ...item, statsLoading: false, statsLoaded: true });
        }
        imagesWithStats = new Map(imagesWithStats);
      }
    }, statsLoadDelay);

    return () => clearTimeout(timeoutId);
  });

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      sortKey = key;
      sortDirection = 'desc';
    }
  }

  function goToPage(page: number) {
    currentPage = Math.max(1, Math.min(page, totalPages));
  }

  function handleContextMenu(e: MouseEvent) {
    const row = (e.target as HTMLElement).closest('tr');
    if (!row) return;
    const imageId = row.dataset.imageId;
    if (!imageId) return;

    const item = paginatedData.find((r) => r.imageId === imageId);
    if (!item) return;

    e.preventDefault();
    selectedImageForMenu = {
      id: item.imageId,
      owner: item.owner,
      album: item.album,
      filename: item.filename,
      tags: item.tags,
      urls: {
        default: `/${item.owner}/${item.album}/${item.filename}`,
        variants: {},
        original: '',
      },
      info: { width: null, height: null, content_type: null, size_bytes: null },
      status: { uploaded: true, deleted_at: null, variants_ready: [], is_encrypted: false },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      alt: null,
      visibility: 'private',
      is_favourited: false,
      expiration_date: null,
      license: '',
      upload: null,
      nsfw: false,
      permission: 'private',
      is_private: true,
    };
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  const contextMenuItems = $derived(
    selectedImageForMenu ? getImageContextMenuItems({ image: selectedImageForMenu }) : []
  );
</script>

{#if loading || (searching && searchResults.length === 0)}
  <div class="flex items-center justify-center py-12">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else if currentDataSource.length === 0 && !searchMode}
  <div class="flex items-center justify-center py-12">
    <p class="text-base-content/60">{t(m.charts_no_image_data)}</p>
  </div>
{:else}
  {#if showHeader}
    <div class="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      {#if title}
        <h2 class="card-title flex items-center gap-2">
          <ImageIcon class="w-5 h-5" />
          {title}
        </h2>
      {/if}
      <div class="flex gap-3 items-center flex-wrap">
        <div class="flex-1 md:flex-initial md:w-80">
          <input
            type="text"
            placeholder={t(m.charts_search_placeholder)}
            class="input input-bordered w-full"
            bind:value={searchQuery}
            onkeydown={(e) => e.key === 'Enter' && handleSearch()}
          />
        </div>
        {#if searchMode}
          <div class="badge badge-primary gap-2">
            Search: "{searchQuery}"
            <button class="btn btn-ghost btn-xs btn-circle" onclick={clearSearch}>✕</button>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  {#if currentDataSource.length === 0}
    <div class="flex flex-col items-center justify-center py-16 px-4">
      <div class="mb-4 p-4 bg-base-200 rounded-full">
        <Compass class="w-12 h-12 text-base-content/40" />
      </div>
      <h3 class="text-lg font-semibold mb-2">{t(m.charts_no_results_title)}</h3>
      <p class="text-base-content/60 text-center max-w-md mb-4">
        {#if searchMode}
          {t(m.charts_no_results_message_search, { query: searchQuery })}
        {:else}
          {t(m.charts_no_results_message)}
        {/if}
      </p>
      {#if searchMode}
        <button class="btn btn-primary btn-sm" onclick={clearSearch}>
          {t(m.charts_clear_search)}
        </button>
      {/if}
    </div>
  {:else}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div oncontextmenu={handleContextMenu}>
      <ImageDetailsList
        images={paginatedData}
        {sortKey}
        {sortDirection}
        onSort={handleSort}
        {days}
        {topCountries}
        {maxVisibleTags}
      />
    </div>

    {#if totalPages > 1}
      <div class="flex items-center justify-between mt-6 gap-4">
        <div class="text-sm text-base-content/60">
          Showing {(currentPage - 1) * pageSize + 1}-{Math.min(
            currentPage * pageSize,
            sortedData.length
          )} of {sortedData.length}
        </div>
        <div class="join">
          <button
            class="join-item btn btn-sm"
            onclick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            <ChevronLeft class="w-4 h-4" />
          </button>
          {#each Array.from({ length: totalPages }, (_, i) => i + 1) as page}
            {#if page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)}
              <button
                class="join-item btn btn-sm {page === currentPage ? 'btn-primary' : ''}"
                onclick={() => goToPage(page)}
              >
                {page}
              </button>
            {:else if page === currentPage - 2 || page === currentPage + 2}
              <button class="join-item btn btn-sm btn-disabled">...</button>
            {/if}
          {/each}
          <button
            class="join-item btn btn-sm"
            onclick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            <ChevronRight class="w-4 h-4" />
          </button>
        </div>
      </div>
    {/if}
  {/if}
{/if}

<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>
