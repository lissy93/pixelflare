<script lang="ts">
  /**
   * TopAlbumsTable Component
   *
   * Displays top albums with sortable columns, bandwidth stats, and mini sparklines.
   * Supports both standalone (stats page) and embedded (albums page) modes.
   */

  import { Folder, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-svelte';
  import type { UsageStatsResource, AlbumResource } from '@pixflare/shared/types';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
  import SparkBar from '$lib/components/charts/SparkBar.svelte';
  import ContextMenu from '$lib/components/ui/ContextMenu.svelte';
  import { getAlbumContextMenuItems } from '$lib/utils/album-context-menu';

  type SortKey = 'album' | 'imageCount' | 'requests' | 'bandwidth' | 'avgPerImage';
  type SortDirection = 'asc' | 'desc';

  interface AlbumRow {
    album: string;
    owner: string;
    title?: string;
    description?: string | null;
    imageCount: number;
    requests: number;
    bandwidth: number;
    avgRequests: number;
    avgBandwidth: number;
    requestsByDay: Array<{ date: string; value: number }>;
  }

  const {
    stats,
    albums,
    loading: _loading = false,
    showPeriodSelector = false,
    selectedPeriod = $bindable(30),
    onPeriodChange,
  }: {
    stats: UsageStatsResource | null;
    albums?: AlbumResource[];
    loading?: boolean;
    showPeriodSelector?: boolean;
    selectedPeriod?: number;
    onPeriodChange?: (period: number) => void;
  } = $props();

  let sortKey = $state<SortKey>('requests');
  let sortDirection = $state<SortDirection>('desc');
  let localSelectedPeriod = $state(selectedPeriod);
  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let selectedAlbumForMenu = $state<AlbumResource | null>(null);

  const periods = [7, 30, 90];

  // Sync local state with bindable prop
  $effect(() => {
    localSelectedPeriod = selectedPeriod;
  });

  // Aggregate data by album
  const albumRows = $derived.by((): AlbumRow[] => {
    if (!stats?.image_flow || stats.image_flow.length === 0) return [];

    const albumMap = new Map<
      string,
      {
        album: string;
        owner: string;
        requests: number;
        bandwidth: number;
        images: Set<string>;
        requestsByDay: Map<string, number>;
      }
    >();

    // Process image flow data
    for (const row of stats.image_flow) {
      const existing = albumMap.get(row.album_slug);
      if (existing) {
        existing.requests += row.requests;
        existing.images.add(row.image_id);
      } else {
        albumMap.set(row.album_slug, {
          album: row.album_slug,
          owner: row.owner,
          requests: row.requests,
          bandwidth: 0,
          images: new Set([row.image_id]),
          requestsByDay: new Map(),
        });
      }
    }

    // Calculate bandwidth and requests by day
    // Since we don't have per-album bandwidth data, distribute proportionally based on request counts
    const totalRequests = Array.from(albumMap.values()).reduce((sum, a) => sum + a.requests, 0);

    if (stats.bandwidth?.by_day && totalRequests > 0) {
      const totalBandwidth = stats.bandwidth.by_day.reduce((sum, item) => sum + item.bytes, 0);

      for (const [_albumSlug, album] of albumMap.entries()) {
        const proportion = album.requests / totalRequests;
        album.bandwidth = Math.round(totalBandwidth * proportion);

        // Set requests by day for sparklines
        for (const item of stats.bandwidth.by_day) {
          album.requestsByDay.set(item.date, Math.round((item.bytes * proportion) / 1000)); // Approximate requests
        }
      }
    }

    // Find matching album resources for titles and descriptions
    const albumResourceMap = new Map<string, AlbumResource>();
    if (albums) {
      for (const album of albums) {
        albumResourceMap.set(album.album, album);
      }
    }

    // Convert to array and add computed fields
    return Array.from(albumMap.values()).map(
      ({ album, owner, requests, bandwidth, images, requestsByDay }) => {
        const albumResource = albumResourceMap.get(album);
        const imageCount = images.size;

        return {
          album,
          owner,
          title: albumResource?.title,
          description: albumResource?.description,
          imageCount,
          requests,
          bandwidth,
          avgRequests: Math.round(requests / imageCount),
          avgBandwidth: Math.round(bandwidth / imageCount),
          requestsByDay: Array.from(requestsByDay.entries())
            .map(([date, value]) => ({ date, value }))
            .sort((a, b) => a.date.localeCompare(b.date)),
        };
      }
    );
  });

  // Sort albums
  const sortedAlbums = $derived.by(() => {
    const sorted = [...albumRows].sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortKey) {
        case 'album':
          aVal = a.album;
          bVal = b.album;
          break;
        case 'imageCount':
          aVal = a.imageCount;
          bVal = b.imageCount;
          break;
        case 'requests':
          aVal = a.requests;
          bVal = b.requests;
          break;
        case 'bandwidth':
          aVal = a.bandwidth;
          bVal = b.bandwidth;
          break;
        case 'avgPerImage':
          // Sort by average requests primarily, bandwidth as tiebreaker
          aVal = a.avgRequests * 1000000 + a.avgBandwidth;
          bVal = b.avgRequests * 1000000 + b.avgBandwidth;
          break;
        default:
          aVal = a.requests;
          bVal = b.requests;
      }

      if (typeof aVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal as string)
          : (bVal as string).localeCompare(aVal);
      }

      return sortDirection === 'asc' ? aVal - (bVal as number) : (bVal as number) - aVal;
    });

    return sorted.slice(0, 10);
  });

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

  function handleContextMenu(e: MouseEvent, albumRow: AlbumRow) {
    e.preventDefault();
    // Don't stop propagation - allow other context menus to close via document listener

    // Find the full album resource if available
    const albumResource = albums?.find((a) => a.album === albumRow.album);
    if (albumResource) {
      selectedAlbumForMenu = albumResource;
      contextMenuPosition = { x: e.clientX, y: e.clientY };
      showContextMenu = true;
    }
  }

  const contextMenuItems = $derived(
    selectedAlbumForMenu
      ? getAlbumContextMenuItems({
          album: selectedAlbumForMenu,
        })
      : []
  );

  // Translations
  const title = $derived.by(() => t(m.stats_chart_topAlbums));
  const noData = $derived.by(() => t(m.stats_empty_noAlbumData));
  const rank = $derived.by(() => t(m.stats_table_rank));
  const albumLabel = $derived.by(() => t(m.stats_table_album));
  const imagesLabel = $derived.by(() => t(m.stats_table_images));
  const requestsLabel = $derived.by(() => t(m.stats_table_requests));
  const bandwidthLabel = $derived.by(() => t(m.stats_mini_bandwidth));
  const avgLabel = $derived.by(() => t(m.stats_table_avgPerImage));
  const trendLabel = $derived.by(() => t(m.stats_table_trend));
</script>

{#snippet sortHeader(key: SortKey, label: string)}
  {@const Icon = getSortIcon(key)}
  <button class="btn btn-ghost btn-xs gap-1" onclick={() => toggleSort(key)}>
    {label}
    <Icon class="w-3 h-3" />
  </button>
{/snippet}

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title flex items-center gap-2">
        <Folder class="w-5 h-5" />
        {title}
      </h2>

      {#if showPeriodSelector}
        <div class="join join-horizontal">
          {#each periods as period}
            <button
              class="btn btn-xs join-item {localSelectedPeriod === period ? 'btn-primary' : ''}"
              onclick={() => {
                localSelectedPeriod = period;
                onPeriodChange?.(period);
              }}
            >
              {period}d
            </button>
          {/each}
        </div>
      {/if}
    </div>

    {#if sortedAlbums.length === 0}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">{noData}</p>
      </div>
    {:else}
      <!-- Desktop Table View -->
      <div class="hidden md:block overflow-x-auto">
        <table class="table table-sm table-zebra w-full">
          <thead>
            <tr>
              <th class="w-12">{rank}</th>
              <th>
                {@render sortHeader('album', albumLabel)}
              </th>
              <th class="text-right">
                {@render sortHeader('imageCount', imagesLabel)}
              </th>
              <th class="text-right">
                {@render sortHeader('requests', requestsLabel)}
              </th>
              <th class="text-right">
                {@render sortHeader('bandwidth', bandwidthLabel)}
              </th>
              <th class="text-right">
                {@render sortHeader('avgPerImage', avgLabel)}
              </th>
              <th class="w-32">{trendLabel}</th>
            </tr>
          </thead>
          <tbody>
            {#each sortedAlbums as album, index}
              <tr
                oncontextmenu={(e) => handleContextMenu(e, album)}
                class="cursor-pointer hover:bg-base-300/50"
              >
                <td class="text-base-content/60">{index + 1}</td>
                <td>
                  <div class="flex flex-col gap-0.5">
                    <a
                      href="/app/albums/{album.album}"
                      class="link link-hover font-medium"
                      title={album.title || album.album}
                    >
                      {album.title || album.album}
                    </a>
                    {#if album.description}
                      <span class="text-xs text-base-content/60 line-clamp-1">
                        {album.description}
                      </span>
                    {/if}
                  </div>
                </td>
                <td class="text-right tabular-nums">{album.imageCount}</td>
                <td class="text-right tabular-nums">{formatCompactNumber(album.requests)}</td>
                <td class="text-right tabular-nums">{formatBytes(album.bandwidth)}</td>
                <td class="text-right tabular-nums text-xs">
                  <div class="flex flex-col gap-0.5 items-end">
                    <span>{formatCompactNumber(album.avgRequests)} req</span>
                    <span class="text-base-content/60">{formatBytes(album.avgBandwidth)}</span>
                  </div>
                </td>
                <td>
                  {#if album.requestsByDay.length > 0}
                    <div class="w-28">
                      <SparkBar
                        data={album.requestsByDay}
                        height="24px"
                        days={localSelectedPeriod}
                      />
                    </div>
                  {:else}
                    <span class="text-xs text-base-content/40">-</span>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Mobile Card View -->
      <div class="md:hidden space-y-3">
        {#each sortedAlbums as album, index}
          <div
            class="card bg-base-100 shadow-sm"
            oncontextmenu={(e) => handleContextMenu(e, album)}
            role="button"
            tabindex="0"
          >
            <div class="card-body p-4">
              <div class="flex items-start justify-between mb-3">
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="badge badge-sm badge-ghost">{index + 1}</span>
                    <a href="/app/albums/{album.album}" class="font-medium link link-hover">
                      {album.title || album.album}
                    </a>
                  </div>
                  {#if album.description}
                    <p class="text-xs text-base-content/60 line-clamp-2">{album.description}</p>
                  {/if}
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 text-sm mb-3">
                <div>
                  <div class="text-xs text-base-content/60">{imagesLabel}</div>
                  <div class="font-semibold tabular-nums">{album.imageCount}</div>
                </div>
                <div>
                  <div class="text-xs text-base-content/60">{requestsLabel}</div>
                  <div class="font-semibold tabular-nums">
                    {formatCompactNumber(album.requests)}
                  </div>
                </div>
                <div>
                  <div class="text-xs text-base-content/60">{bandwidthLabel}</div>
                  <div class="font-semibold tabular-nums">{formatBytes(album.bandwidth)}</div>
                </div>
                <div>
                  <div class="text-xs text-base-content/60">{avgLabel}</div>
                  <div class="text-xs tabular-nums">
                    {formatCompactNumber(album.avgRequests)} req • {formatBytes(album.avgBandwidth)}
                  </div>
                </div>
              </div>

              {#if album.requestsByDay.length > 0}
                <div>
                  <div class="text-xs text-base-content/60 mb-1">{trendLabel}</div>
                  <SparkBar data={album.requestsByDay} height="32px" days={localSelectedPeriod} />
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<!-- Context Menu -->
<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>
