<script lang="ts">
  /**
   * VariantBreakdownTable Component
   *
   * Comprehensive sortable table showing all variant metrics
   */

  import { Table, ArrowUpDown, ArrowUp, ArrowDown } from '@lucide/svelte';
  import type { VariantMetrics } from '$lib/utils/variant-helpers';
  import { formatBytes, formatNumber } from '$lib/utils/format';

  const {
    variants,
    loading = false,
  }: {
    variants: VariantMetrics[];
    loading?: boolean;
  } = $props();

  type SortKey = 'name' | 'type' | 'requests' | 'bandwidth' | 'avgBytes';
  type SortDirection = 'asc' | 'desc';

  let sortKey = $state<SortKey>('requests');
  let sortDirection = $state<SortDirection>('desc');
  let currentPage = $state(1);
  const itemsPerPage = 20;

  const sortedVariants = $derived.by(() => {
    const sorted = [...variants].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      switch (sortKey) {
        case 'name':
          aVal = a.name;
          bVal = b.name;
          break;
        case 'type':
          aVal = a.type;
          bVal = b.type;
          break;
        case 'requests':
          aVal = a.requests;
          bVal = b.requests;
          break;
        case 'bandwidth':
          aVal = a.bandwidth;
          bVal = b.bandwidth;
          break;
        case 'avgBytes':
          aVal = a.avgBytesPerRequest;
          bVal = b.avgBytesPerRequest;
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

    return sorted;
  });

  const totalPages = $derived(Math.ceil(sortedVariants.length / itemsPerPage));
  const paginatedVariants = $derived(
    sortedVariants.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
  );
  const startIndex = $derived((currentPage - 1) * itemsPerPage);

  // Reset to page 1 when sorting changes
  $effect(() => {
    void sortKey;
    void sortDirection;
    currentPage = 1;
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
    <h2 class="card-title flex items-center gap-2 mb-4">
      <Table class="w-5 h-5" />
      All Variants Breakdown
    </h2>

    {#if loading}
      <div class="space-y-2">
        {#each Array(8) as _}
          <div class="skeleton h-12 w-full"></div>
        {/each}
      </div>
    {:else if sortedVariants.length === 0}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">No variant data available</p>
      </div>
    {:else}
      <!-- Desktop Table View -->
      <div class="hidden md:block overflow-x-auto">
        <table class="table table-sm table-zebra w-full">
          <thead>
            <tr>
              <th class="w-12">#</th>
              <th>{@render sortHeader('name', 'Variant')}</th>
              <th>{@render sortHeader('type', 'Type')}</th>
              <th class="text-right">{@render sortHeader('requests', 'Requests')}</th>
              <th class="text-right">{@render sortHeader('bandwidth', 'Bandwidth')}</th>
              <th class="text-right">{@render sortHeader('avgBytes', 'Avg/Request')}</th>
              <th class="text-right">% Requests</th>
              <th class="text-right">% Bandwidth</th>
            </tr>
          </thead>
          <tbody>
            {#each paginatedVariants as variant, index}
              <tr class="hover">
                <td class="text-base-content/60">{startIndex + index + 1}</td>
                <td>
                  <div class="flex flex-col gap-0.5">
                    <span class="font-medium" title={variant.name}>{variant.name}</span>
                    {#if variant.type === 'preset' && variant.description}
                      <span
                        class="text-xs text-base-content/60 line-clamp-1"
                        title={variant.description}
                      >
                        {variant.description}
                      </span>
                    {:else if variant.dimensions}
                      {@const dims = variant.dimensions}
                      <span class="text-xs text-base-content/60">
                        {#if dims.width && dims.height}
                          {dims.width}×{dims.height}px
                        {:else if dims.width}
                          {dims.width}px width
                        {:else if dims.height}
                          {dims.height}px height
                        {/if}
                      </span>
                    {/if}
                  </div>
                </td>
                <td>
                  <span
                    class="badge badge-{variant.type === 'preset' ? 'primary' : 'accent'} badge-sm"
                  >
                    {variant.type === 'preset' ? 'Preset' : 'Custom'}
                  </span>
                </td>
                <td class="text-right tabular-nums">{formatNumber(variant.requests)}</td>
                <td class="text-right tabular-nums">{formatBytes(variant.bandwidth)}</td>
                <td class="text-right tabular-nums">{formatBytes(variant.avgBytesPerRequest)}</td>
                <td class="text-right tabular-nums">{variant.requestsPercent.toFixed(1)}%</td>
                <td class="text-right tabular-nums">{variant.bandwidthPercent.toFixed(1)}%</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Mobile Card View -->
      <div class="md:hidden space-y-3">
        {#each paginatedVariants as variant, index}
          <div class="card bg-base-100 shadow-xs">
            <div class="card-body p-4">
              <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="badge badge-sm badge-ghost">#{startIndex + index + 1}</span>
                    <span class="font-semibold truncate" title={variant.name}>{variant.name}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span
                      class="badge badge-{variant.type === 'preset'
                        ? 'primary'
                        : 'accent'} badge-xs"
                    >
                      {variant.type === 'preset' ? 'Preset' : 'Custom'}
                    </span>
                    {#if variant.dimensions}
                      {@const dims = variant.dimensions}
                      <span class="text-xs text-base-content/60">
                        {#if dims.width && dims.height}
                          {dims.width}×{dims.height}px
                        {:else if dims.width}
                          {dims.width}px
                        {:else if dims.height}
                          {dims.height}px
                        {/if}
                      </span>
                    {/if}
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <div class="text-xs text-base-content/60">Requests</div>
                  <div class="font-semibold tabular-nums">{formatNumber(variant.requests)}</div>
                  <div class="text-xs text-base-content/50">
                    {variant.requestsPercent.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div class="text-xs text-base-content/60">Bandwidth</div>
                  <div class="font-semibold tabular-nums">{formatBytes(variant.bandwidth)}</div>
                  <div class="text-xs text-base-content/50">
                    {variant.bandwidthPercent.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div class="mt-2 pt-2 border-t border-base-content/10">
                <div class="text-xs text-base-content/60">Avg per request</div>
                <div class="text-sm font-semibold tabular-nums">
                  {formatBytes(variant.avgBytesPerRequest)}
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>

      <!-- Pagination -->
      {#if totalPages > 1}
        <div class="flex items-center justify-between mt-6 flex-wrap gap-4">
          <div class="text-sm text-base-content/60">
            Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, sortedVariants.length)} of {sortedVariants.length}
            variants
          </div>

          <div class="join">
            <button
              class="join-item btn btn-sm"
              disabled={currentPage === 1}
              onclick={() => (currentPage = 1)}
            >
              «
            </button>
            <button
              class="join-item btn btn-sm"
              disabled={currentPage === 1}
              onclick={() => (currentPage = currentPage - 1)}
            >
              ‹
            </button>

            {#if totalPages <= 7}
              {#each Array(totalPages) as _, pageNum}
                <button
                  class="join-item btn btn-sm {currentPage === pageNum + 1 ? 'btn-primary' : ''}"
                  onclick={() => (currentPage = pageNum + 1)}
                >
                  {pageNum + 1}
                </button>
              {/each}
            {:else if currentPage <= 3}
              {#each Array(5) as _, pageNum}
                <button
                  class="join-item btn btn-sm {currentPage === pageNum + 1 ? 'btn-primary' : ''}"
                  onclick={() => (currentPage = pageNum + 1)}
                >
                  {pageNum + 1}
                </button>
              {/each}
              <button class="join-item btn btn-sm btn-disabled">...</button>
              <button class="join-item btn btn-sm" onclick={() => (currentPage = totalPages)}>
                {totalPages}
              </button>
            {:else if currentPage >= totalPages - 2}
              <button class="join-item btn btn-sm" onclick={() => (currentPage = 1)}> 1 </button>
              <button class="join-item btn btn-sm btn-disabled">...</button>
              {#each Array(5) as _, i}
                {@const pageNum = totalPages - 4 + i}
                <button
                  class="join-item btn btn-sm {currentPage === pageNum ? 'btn-primary' : ''}"
                  onclick={() => (currentPage = pageNum)}
                >
                  {pageNum}
                </button>
              {/each}
            {:else}
              <button class="join-item btn btn-sm" onclick={() => (currentPage = 1)}> 1 </button>
              <button class="join-item btn btn-sm btn-disabled">...</button>
              {#each Array(3) as _, i}
                {@const pageNum = currentPage - 1 + i}
                <button
                  class="join-item btn btn-sm {currentPage === pageNum ? 'btn-primary' : ''}"
                  onclick={() => (currentPage = pageNum)}
                >
                  {pageNum}
                </button>
              {/each}
              <button class="join-item btn btn-sm btn-disabled">...</button>
              <button class="join-item btn btn-sm" onclick={() => (currentPage = totalPages)}>
                {totalPages}
              </button>
            {/if}

            <button
              class="join-item btn btn-sm"
              disabled={currentPage === totalPages}
              onclick={() => (currentPage = currentPage + 1)}
            >
              ›
            </button>
            <button
              class="join-item btn btn-sm"
              disabled={currentPage === totalPages}
              onclick={() => (currentPage = totalPages)}
            >
              »
            </button>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>
