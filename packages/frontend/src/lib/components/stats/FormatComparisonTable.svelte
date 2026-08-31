<script lang="ts">
  /**
   * FormatComparisonTable Component
   *
   * Sortable table showing format performance metrics:
   * - Format name with color indicator
   * - Request count
   * - Bandwidth usage
   * - Average bytes per request
   * - Efficiency score (stars rating)
   */

  import { Star, ArrowUpDown, ArrowUp, ArrowDown } from '@lucide/svelte';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';
  import { getFormatLabel, getFormatColor } from '$lib/utils/format-helpers';
  import type { FormatMetrics } from '$lib/utils/format-helpers';

  const {
    metrics,
    loading = false,
  }: {
    metrics: FormatMetrics[];
    loading?: boolean;
  } = $props();

  type SortKey = 'format' | 'requests' | 'bandwidth' | 'avgBytesPerRequest' | 'efficiencyScore';
  let sortKey = $state<SortKey>('requests');
  let sortAsc = $state(false);

  const sortedMetrics = $derived.by(() => {
    const sorted = [...metrics].sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortKey) {
        case 'format':
          aVal = a.format;
          bVal = b.format;
          break;
        case 'requests':
          aVal = a.requests;
          bVal = b.requests;
          break;
        case 'bandwidth':
          aVal = a.bandwidth;
          bVal = b.bandwidth;
          break;
        case 'avgBytesPerRequest':
          aVal = a.avgBytesPerRequest;
          bVal = b.avgBytesPerRequest;
          break;
        case 'efficiencyScore':
          aVal = a.efficiencyScore;
          bVal = b.efficiencyScore;
          break;
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }

      return sortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

    return sorted;
  });

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      sortAsc = !sortAsc;
    } else {
      sortKey = key;
      sortAsc = false;
    }
  }

  function getEfficiencyStars(score: number): number {
    if (score >= 90) return 5;
    if (score >= 75) return 4;
    if (score >= 60) return 3;
    if (score >= 40) return 2;
    return 1;
  }
</script>

<div class="overflow-x-auto">
  <table class="table table-xs table-zebra">
    <thead>
      <tr>
        <th>
          <button
            class="btn btn-ghost btn-xs gap-1 {sortKey === 'format' ? 'btn-active' : ''}"
            onclick={() => handleSort('format')}
            aria-label="Sort by format"
          >
            Format
            {#if sortKey === 'format'}
              {#if sortAsc}
                <ArrowUp class="w-3 h-3" />
              {:else}
                <ArrowDown class="w-3 h-3" />
              {/if}
            {:else}
              <ArrowUpDown class="w-3 h-3" />
            {/if}
          </button>
        </th>
        <th>
          <button
            class="btn btn-ghost btn-xs gap-1 {sortKey === 'requests' ? 'btn-active' : ''}"
            onclick={() => handleSort('requests')}
            aria-label="Sort by requests"
          >
            Requests
            {#if sortKey === 'requests'}
              {#if sortAsc}
                <ArrowUp class="w-3 h-3" />
              {:else}
                <ArrowDown class="w-3 h-3" />
              {/if}
            {:else}
              <ArrowUpDown class="w-3 h-3" />
            {/if}
          </button>
        </th>
        <th>
          <button
            class="btn btn-ghost btn-xs gap-1 {sortKey === 'bandwidth' ? 'btn-active' : ''}"
            onclick={() => handleSort('bandwidth')}
            aria-label="Sort by bandwidth"
          >
            Bandwidth
            {#if sortKey === 'bandwidth'}
              {#if sortAsc}
                <ArrowUp class="w-3 h-3" />
              {:else}
                <ArrowDown class="w-3 h-3" />
              {/if}
            {:else}
              <ArrowUpDown class="w-3 h-3" />
            {/if}
          </button>
        </th>
        <th>
          <button
            class="btn btn-ghost btn-xs gap-1 {sortKey === 'avgBytesPerRequest'
              ? 'btn-active'
              : ''}"
            onclick={() => handleSort('avgBytesPerRequest')}
            aria-label="Sort by average size"
          >
            Avg Size
            {#if sortKey === 'avgBytesPerRequest'}
              {#if sortAsc}
                <ArrowUp class="w-3 h-3" />
              {:else}
                <ArrowDown class="w-3 h-3" />
              {/if}
            {:else}
              <ArrowUpDown class="w-3 h-3" />
            {/if}
          </button>
        </th>
        <th>
          <button
            class="btn btn-ghost btn-xs gap-1 {sortKey === 'efficiencyScore' ? 'btn-active' : ''}"
            onclick={() => handleSort('efficiencyScore')}
            aria-label="Sort by efficiency"
          >
            Efficiency
            {#if sortKey === 'efficiencyScore'}
              {#if sortAsc}
                <ArrowUp class="w-3 h-3" />
              {:else}
                <ArrowDown class="w-3 h-3" />
              {/if}
            {:else}
              <ArrowUpDown class="w-3 h-3" />
            {/if}
          </button>
        </th>
      </tr>
    </thead>
    <tbody>
      {#if loading}
        {#each Array(5) as _}
          <tr>
            <td><div class="skeleton h-4 w-20"></div></td>
            <td><div class="skeleton h-4 w-16"></div></td>
            <td><div class="skeleton h-4 w-16"></div></td>
            <td><div class="skeleton h-4 w-16"></div></td>
            <td><div class="skeleton h-4 w-20"></div></td>
          </tr>
        {/each}
      {:else if metrics.length === 0}
        <tr>
          <td colspan="5" class="text-center text-base-content/50">No format data available</td>
        </tr>
      {:else}
        {#each sortedMetrics as format}
          {@const stars = getEfficiencyStars(format.efficiencyScore)}
          <tr>
            <td>
              <div class="flex items-center gap-2">
                <div
                  class="w-3 h-3 rounded-sm"
                  style="background-color: {getFormatColor(format.format)}"
                ></div>
                <span class="font-semibold">{getFormatLabel(format.format)}</span>
                {#if format.isModern}
                  <span class="badge badge-success badge-xs">Modern</span>
                {/if}
              </div>
            </td>
            <td class="font-mono text-xs">
              {formatCompactNumber(format.requests)}
              <span class="text-base-content/50">({format.requestsPercent.toFixed(1)}%)</span>
            </td>
            <td class="font-mono text-xs">
              {formatBytes(format.bandwidth)}
              <span class="text-base-content/50">({format.bandwidthPercent.toFixed(1)}%)</span>
            </td>
            <td class="font-mono text-xs">
              {formatBytes(format.avgBytesPerRequest)}
            </td>
            <td>
              <div class="flex items-center gap-1">
                {#each Array(5) as _, i}
                  <Star
                    class="w-3 h-3 {i < stars
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-base-300'}"
                  />
                {/each}
                <span class="text-xs text-base-content/50 ml-1">
                  {format.efficiencyScore}
                </span>
              </div>
            </td>
          </tr>
        {/each}
      {/if}
    </tbody>
  </table>
</div>
