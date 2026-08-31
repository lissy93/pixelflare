<script lang="ts" module>
  export interface ImageRow {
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
    createdAt?: string;
    sizeBytes?: number | null;
  }

  export interface ImageWithStats extends ImageRow {
    statsLoading?: boolean;
    statsLoaded?: boolean;
  }

  export interface ImageDetailsColumns {
    showStats?: boolean;
    showTrend?: boolean;
    showVariants?: boolean;
    showInfo?: boolean;
  }

  export type SortKey = 'filename' | 'totalRequests' | 'totalBandwidth' | 'createdAt' | 'sizeBytes';
  export type SortDirection = 'asc' | 'desc';
</script>

<script lang="ts">
  import { ArrowUpDown, ArrowUp, ArrowDown, Compass } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import { formatRelativeTime, formatBytes } from '$lib/utils/format';
  import ImageInfoCell from '../charts/table-cells/ImageInfoCell.svelte';
  import StatsCell from '../charts/table-cells/StatsCell.svelte';
  import TrendCell from '../charts/table-cells/TrendCell.svelte';
  import VariantsCountriesCell from '../charts/table-cells/VariantsCountriesCell.svelte';

  const {
    images,
    columns = {},
    maxVisibleTags = 3,
    topCountries = 5,
    days = 30,
    loading = false,
    emptyMessage,
    sortKey,
    sortDirection,
    onSort,
    selectedIds,
    rangePreviewIds,
    onToggleSelection,
    onHover,
  }: {
    images: ImageWithStats[];
    columns?: ImageDetailsColumns;
    maxVisibleTags?: number;
    topCountries?: number;
    days?: number;
    loading?: boolean;
    emptyMessage?: string;
    sortKey?: SortKey;
    sortDirection?: SortDirection;
    onSort?: (key: SortKey) => void;
    selectedIds?: Set<string>;
    rangePreviewIds?: Set<string>;
    onToggleSelection?: (imageId: string, shiftKey: boolean, ctrlKey: boolean) => void;
    onHover?: (imageId: string, shiftKey: boolean) => void;
  } = $props();

  const showStats = $derived(columns.showStats !== false);
  const showTrend = $derived(columns.showTrend !== false);
  const showVariants = $derived(columns.showVariants !== false);
  const showInfo = $derived(columns.showInfo === true);
  const sortable = $derived(!!onSort);
  const selectable = $derived(!!onToggleSelection && !!selectedIds);
</script>

{#snippet sortHeader(key: SortKey, label: string)}
  {#if sortable}
    <button class="btn btn-ghost btn-xs gap-1" onclick={() => onSort?.(key)}>
      {label}
      {#if sortKey === key && sortDirection === 'asc'}
        <ArrowUp class="w-3 h-3" />
      {:else if sortKey === key}
        <ArrowDown class="w-3 h-3" />
      {:else}
        <ArrowUpDown class="w-3 h-3" />
      {/if}
    </button>
  {:else}
    {label}
  {/if}
{/snippet}

{#if loading}
  <div class="flex items-center justify-center py-12">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else if images.length === 0}
  <div class="flex flex-col items-center justify-center py-16 px-4">
    <div class="mb-4 p-4 bg-base-200 rounded-full">
      <Compass class="w-12 h-12 text-base-content/40" />
    </div>
    <p class="text-base-content/60 text-center max-w-md">
      {emptyMessage || t(m.charts_no_image_data)}
    </p>
  </div>
{:else}
  <div class="overflow-x-auto">
    <table class="table table-sm table-zebra w-full">
      <thead class="hidden md:table-header-group">
        <tr>
          {#if selectable}<th class="w-8"></th>{/if}
          <th class="w-48">Image</th>
          {#if showInfo}
            <th class="w-24">{@render sortHeader('sizeBytes', 'Size')}</th>
            <th class="w-28">{@render sortHeader('createdAt', 'Date')}</th>
          {/if}
          {#if showStats}
            <th class="w-24">{@render sortHeader('totalRequests', t(m.charts_requests))}</th>
            <th class="w-28">{@render sortHeader('totalBandwidth', t(m.charts_bandwidth))}</th>
          {/if}
          {#if showTrend}
            <th class="w-24">{t(m.charts_trend)}</th>
          {/if}
          {#if showVariants}
            <th class="w-16">{t(m.charts_variants)}</th>
            <th class="w-32">{t(m.charts_top_countries)}</th>
          {/if}
        </tr>
      </thead>
      <tbody>
        {#each images as row (row.imageId)}
          {@const isSelected = selectable && selectedIds?.has(row.imageId)}
          {@const isPreview = selectable && rangePreviewIds?.has(row.imageId)}
          <tr
            class="md:table-row flex flex-col border-b md:border-0 pb-4 md:pb-0 mb-4 md:mb-0 cursor-pointer hover:bg-base-300/50
              {isSelected ? 'bg-primary/10' : ''} {isPreview ? 'bg-primary/5' : ''}"
            data-image-id={row.imageId}
            onclick={selectable
              ? (e) => onToggleSelection?.(row.imageId, e.shiftKey, e.ctrlKey || e.metaKey)
              : undefined}
            onmouseenter={selectable ? (e) => onHover?.(row.imageId, e.shiftKey) : undefined}
          >
            {#if selectable}
              <td class="w-8 md:table-cell block">
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm checkbox-primary"
                  checked={isSelected}
                  onclick={(e) => {
                    e.stopPropagation();
                    onToggleSelection?.(row.imageId, e.shiftKey, e.ctrlKey || e.metaKey);
                  }}
                />
              </td>
            {/if}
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

            {#if showInfo}
              <td class="tabular-nums hidden md:table-cell text-sm text-base-content/70">
                {row.sizeBytes ? formatBytes(row.sizeBytes) : '-'}
              </td>
              <td class="hidden md:table-cell text-sm text-base-content/70">
                {row.createdAt ? formatRelativeTime(row.createdAt) : '-'}
              </td>
              <!-- Mobile: inline info -->
              <td class="md:hidden block">
                <div class="grid grid-cols-2 gap-3 text-sm mt-2">
                  <div>
                    <div class="text-xs opacity-60">Size</div>
                    <div class="tabular-nums">
                      {row.sizeBytes ? formatBytes(row.sizeBytes) : '-'}
                    </div>
                  </div>
                  <div>
                    <div class="text-xs opacity-60">Date</div>
                    <div>{row.createdAt ? formatRelativeTime(row.createdAt) : '-'}</div>
                  </div>
                </div>
              </td>
            {/if}

            {#if showStats}
              <StatsCell
                totalRequests={row.totalRequests}
                totalBandwidth={row.totalBandwidth}
                loading={row.statsLoading}
              />
            {/if}

            {#if showTrend}
              <TrendCell requestsByDay={row.requestsByDay} loading={row.statsLoading} {days} />
            {/if}

            {#if showVariants}
              <VariantsCountriesCell
                variantBreakdown={row.variantBreakdown}
                countryBreakdown={row.countryBreakdown}
                totalRequests={row.totalRequests}
                {topCountries}
                loading={row.statsLoading}
              />
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
