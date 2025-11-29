<script lang="ts">
  import { formatBytes } from '$lib/utils/format';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';

  const {
    totalRequests,
    totalBandwidth,
    loading = false,
  }: {
    totalRequests: number;
    totalBandwidth: number;
    loading?: boolean;
  } = $props();
</script>

{#if loading}
  <!-- Desktop loading -->
  <td class="hidden md:table-cell"><div class="skeleton h-4 w-16"></div></td>
  <td class="hidden md:table-cell"><div class="skeleton h-4 w-16"></div></td>

  <!-- Mobile loading -->
  <td class="md:hidden block">
    <div class="grid grid-cols-2 gap-3 mt-3">
      <div class="skeleton h-12 w-full"></div>
      <div class="skeleton h-12 w-full"></div>
    </div>
  </td>
{:else}
  <!-- Desktop: separate columns -->
  <td class="tabular-nums hidden md:table-cell">{formatCompactNumber(totalRequests)}</td>
  <td class="tabular-nums hidden md:table-cell">{formatBytes(totalBandwidth)}</td>

  <!-- Mobile: grid layout -->
  <td class="md:hidden block">
    <div class="grid grid-cols-2 gap-3 text-sm mt-3">
      <div>
        <div class="text-xs opacity-60">Requests</div>
        <div class="font-semibold tabular-nums">{formatCompactNumber(totalRequests)}</div>
      </div>
      <div>
        <div class="text-xs opacity-60">Bandwidth</div>
        <div class="font-semibold tabular-nums">{formatBytes(totalBandwidth)}</div>
      </div>
    </div>
  </td>
{/if}
