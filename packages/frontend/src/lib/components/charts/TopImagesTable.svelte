<script lang="ts">
  /**
   * TopImagesTable Component
   *
   * Interactive table showing top images with preview, stats, sparklines, and more.
   * Features: sorting, search, pagination, responsive layout (cards on mobile, table on desktop)
   *
   * Performance optimizations:
   * - Progressive loading: renders images immediately, fetches stats lazily
   * - Per-page stats fetching: only loads stats for visible paginated items
   * - Configurable delays to prevent unnecessary fetches
   */

  import {
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Image as ImageIcon,
    Compass,
    ChevronLeft,
    ChevronRight,
  } from 'lucide-svelte';
  import { PAGINATION } from '@pixflare/config';
  import { getImageStatsBatch, getImagesBatch, listImages } from '$lib/api/client';
  import { requestManager } from '$lib/utils/request-utils';
  import { t, m } from '$lib/utils/language';
  import ImageInfoCell from './table-cells/ImageInfoCell.svelte';
  import StatsCell from './table-cells/StatsCell.svelte';
  import TrendCell from './table-cells/TrendCell.svelte';
  import VariantsCountriesCell from './table-cells/VariantsCountriesCell.svelte';
  import ContextMenu from '$lib/components/ui/ContextMenu.svelte';
  import { getImageContextMenuItems } from '$lib/utils/image-context-menu';
  import type { ImageResource, ImageStatsResource } from '$shared/types';

  interface ImageRow {
    imageId: string;
    owner: string;
    album: string;
    filename: string;
    tags: string[];
    totalRequests: number;
    totalBandwidth: number;
    requestsByDay: Array<{ date: string; value: number }>;
    variantBreakdown: Record<string, number>;
    countryBreakdown: Record<string, number>;
  }

  interface ImageWithStats extends ImageRow {
    statsLoading?: boolean;
    statsLoaded?: boolean;
  }

  const {
    data,
    loading = false,
    days = 30,
    showHeader = false,
    albumMode = false,
    albumSlug,
    pageSize = PAGINATION.DEFAULT_LIMIT,
    searchLimit = 25,
    statsLoadDelay = 100,
    topCountries = 5,
    maxVisibleTags = 3,
    disableInternalPagination = false,
    disableInternalSorting = false,
    hideSearch = false,
    title,
  }: {
    data: ImageRow[];
    loading?: boolean;
    days?: number;
    showHeader?: boolean;
    albumMode?: boolean;
    albumSlug?: string;
    pageSize?: number;
    searchLimit?: number;
    statsLoadDelay?: number;
    topCountries?: number;
    maxVisibleTags?: number;
    disableInternalPagination?: boolean;
    disableInternalSorting?: boolean;
    hideSearch?: boolean;
    title?: string;
  } = $props();

  type SortKey = 'filename' | 'totalRequests' | 'totalBandwidth';
  type SortDirection = 'asc' | 'desc';

  // State
  let sortKey = $state<SortKey>('totalRequests');
  let sortDirection = $state<SortDirection>('desc');
  let searchQuery = $state('');
  let searchMode = $state(false);
  let searchResults = $state<ImageWithStats[]>([]);
  let searching = $state(false);
  let imagesWithStats = $state<Map<string, ImageWithStats>>(new Map());
  let currentPage = $state(1);
  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let selectedImageForMenu = $state<ImageResource | null>(null);

  // Data source: combine incoming data with loaded stats
  const currentDataSource = $derived.by(() => {
    const source = searchMode ? searchResults : data;
    return source.map((img) => {
      const cached = imagesWithStats.get(img.imageId);
      return cached || { ...img, statsLoading: false, statsLoaded: false };
    });
  });

  // Filter and sort
  const sortedData = $derived.by(() => {
    // If internal sorting is disabled, use data as-is (parent handles sorting)
    if (disableInternalSorting) {
      return currentDataSource;
    }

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

  // Pagination
  const totalPages = $derived(
    disableInternalPagination ? 1 : Math.ceil(sortedData.length / pageSize)
  );
  const paginatedData = $derived(
    disableInternalPagination
      ? sortedData
      : sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  );

  // Search handler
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
      const response = await listImages({
        search: query,
        limit: searchLimit,
        sort: 'relevance',
        album: albumMode && albumSlug ? albumSlug : undefined,
      });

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
      console.error('Search failed:', err);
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

  // Lazy batch stats loading - for all visible items at once
  $effect(() => {
    const items = paginatedData;

    // Skip if no items
    if (items.length === 0) return;

    // Filter items that need stats
    const itemsNeedingStats = items.filter((item) => !item.statsLoading && !item.statsLoaded);
    if (itemsNeedingStats.length === 0) return;

    // Load stats after delay
    const timeoutId = setTimeout(async () => {
      // Mark all as loading
      for (const item of itemsNeedingStats) {
        imagesWithStats.set(item.imageId, { ...item, statsLoading: true });
      }
      imagesWithStats = new Map(imagesWithStats);

      try {
        const imageIds = itemsNeedingStats.map((item) => item.imageId);

        // Fetch stats and image details in parallel
        const [statsArray, imagesArray] = await Promise.all([
          requestManager.batchRequest(imageIds, (ids) => getImageStatsBatch(ids, days), {
            skipCache: false,
          }),
          !searchMode && !albumMode
            ? requestManager.batchRequest(imageIds, (ids) => getImagesBatch(ids), {
                skipCache: false,
              })
            : Promise.resolve(null),
        ]);

        // Build ID-based maps for safe lookup (SQL IN clause doesn't guarantee order)
        const statsMap = new Map<string, ImageStatsResource>(
          statsArray.map((s) => [s.image_id, s])
        );
        const imagesMap = new Map<string, ImageResource>(
          (imagesArray || []).map((img) => [img.id, img])
        );

        // Enrich items with stats
        for (const item of itemsNeedingStats) {
          const stats = statsMap.get(item.imageId);
          const image = imagesMap.get(item.imageId);

          if (!stats) {
            // Stats missing for this image (e.g. not owned); mark as loaded
            imagesWithStats.set(item.imageId, { ...item, statsLoading: false, statsLoaded: true });
            continue;
          }

          const enrichedItem: ImageWithStats = {
            ...item,
            tags: image?.tags || item.tags,
            totalRequests: stats.requests.total_count,
            totalBandwidth: stats.bandwidth.total_bytes,
            variantBreakdown: stats.requests.by_variant,
            countryBreakdown: stats.requests.by_country || {},
            requestsByDay:
              stats.requests.by_day?.map((d) => ({
                date: d.date,
                value: d.count,
              })) || [],
            statsLoading: false,
            statsLoaded: true,
          };
          imagesWithStats.set(item.imageId, enrichedItem);
        }

        // Trigger reactivity
        imagesWithStats = new Map(imagesWithStats);
      } catch (err) {
        console.error('Failed to fetch batch stats:', err);
        // Mark all as loaded even on error
        for (const item of itemsNeedingStats) {
          imagesWithStats.set(item.imageId, { ...item, statsLoading: false, statsLoaded: true });
        }
        imagesWithStats = new Map(imagesWithStats);
      }
    }, statsLoadDelay);

    return () => clearTimeout(timeoutId);
  });

  // Utility functions
  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      sortKey = key;
      sortDirection = 'desc';
    }
  }

  function getSortIcon(key: SortKey) {
    if (sortKey !== key) return ArrowUpDown;
    return sortDirection === 'asc' ? ArrowUp : ArrowDown;
  }

  function goToPage(page: number) {
    currentPage = Math.max(1, Math.min(page, totalPages));
  }

  function handleContextMenu(e: MouseEvent, row: ImageWithStats) {
    e.preventDefault();
    // Don't stop propagation - allow other context menus to close via document listener

    // Create a minimal ImageResource from the row data
    const imageResource: ImageResource = {
      id: row.imageId,
      owner: row.owner,
      album: row.album,
      filename: row.filename,
      tags: row.tags,
      urls: {
        default: `/${row.owner}/${row.album}/${row.filename}`,
        variants: {},
        original: '',
      },
      info: {
        width: null,
        height: null,
        content_type: null,
        size_bytes: null,
      },
      status: {
        uploaded: true,
        deleted_at: null,
        variants_ready: [],
        is_encrypted: false,
      },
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

    selectedImageForMenu = imageResource;
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  const contextMenuItems = $derived(
    selectedImageForMenu
      ? getImageContextMenuItems({
          image: selectedImageForMenu,
        })
      : []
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
  <!-- Header with search -->
  {#if showHeader}
    <div class="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      {#if title}
        <h2 class="card-title flex items-center gap-2">
          <ImageIcon class="w-5 h-5" />
          {title}
        </h2>
      {/if}
      {#if !hideSearch}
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
      {/if}
    </div>
  {/if}

  {#if currentDataSource.length === 0}
    <!-- Empty state -->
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
    <!-- Unified responsive table -->
    <div class="overflow-x-auto">
      <table class="table table-sm table-zebra w-full">
        <thead class="hidden md:table-header-group">
          <tr>
            <th class="w-48">Image</th>
            <th class="w-24">
              {#if disableInternalSorting}
                {t(m.charts_requests)}
              {:else}
                <button
                  class="btn btn-ghost btn-xs gap-1"
                  onclick={() => toggleSort('totalRequests')}
                >
                  {#if sortKey === 'totalRequests'}
                    {@const Icon = getSortIcon('totalRequests')}
                    {t(m.charts_requests)}
                    <Icon class="w-3 h-3" />
                  {:else}
                    {t(m.charts_requests)} <ArrowUpDown class="w-3 h-3" />
                  {/if}
                </button>
              {/if}
            </th>
            <th class="w-28">
              {#if disableInternalSorting}
                {t(m.charts_bandwidth)}
              {:else}
                <button
                  class="btn btn-ghost btn-xs gap-1"
                  onclick={() => toggleSort('totalBandwidth')}
                >
                  {#if sortKey === 'totalBandwidth'}
                    {@const Icon = getSortIcon('totalBandwidth')}
                    {t(m.charts_bandwidth)}
                    <Icon class="w-3 h-3" />
                  {:else}
                    {t(m.charts_bandwidth)} <ArrowUpDown class="w-3 h-3" />
                  {/if}
                </button>
              {/if}
            </th>
            <th class="w-24">{t(m.charts_trend)}</th>
            <th class="w-16">{t(m.charts_variants)}</th>
            <th class="w-32">{t(m.charts_top_countries)}</th>
          </tr>
        </thead>
        <tbody>
          {#each paginatedData as row (row.imageId)}
            <tr
              class="md:table-row flex flex-col border-b md:border-0 pb-4 md:pb-0 mb-4 md:mb-0 cursor-pointer hover:bg-base-300/50"
              oncontextmenu={(e) => handleContextMenu(e, row)}
            >
              <td class="max-w-48 md:table-cell block">
                <ImageInfoCell
                  owner={row.owner}
                  album={row.album}
                  filename={row.filename}
                  tags={row.tags}
                  {maxVisibleTags}
                  imageSize="w-16 h-16 md:w-10 md:h-10"
                />
              </td>

              <StatsCell
                totalRequests={row.totalRequests}
                totalBandwidth={row.totalBandwidth}
                loading={row.statsLoading}
              />

              <TrendCell requestsByDay={row.requestsByDay} loading={row.statsLoading} {days} />

              <VariantsCountriesCell
                variantBreakdown={row.variantBreakdown}
                countryBreakdown={row.countryBreakdown}
                totalRequests={row.totalRequests}
                {topCountries}
                loading={row.statsLoading}
              />
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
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

<!-- Context Menu -->
<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>
