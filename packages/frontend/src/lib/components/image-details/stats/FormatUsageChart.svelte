<script lang="ts">
  /**
   * FormatUsageChart Component
   *
   * Displays dual horizontal bars showing format distribution:
   * - Requests breakdown by format
   * - Bandwidth breakdown by format
   */

  import type { ImageStatsResource } from '@pixflare/shared/types';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { getFormatLabel, getFormatColor } from '$lib/utils/format-helpers';

  const { stats }: { stats: ImageStatsResource } = $props();

  interface FormatData {
    format: string;
    label: string;
    color: string;
    requests: number;
    requestsPercent: number;
    bandwidth: number;
    bandwidthPercent: number;
  }

  const formatData = $derived.by((): FormatData[] => {
    const requestsByFormat = stats.requests.by_format || {};
    const bandwidthByFormat = stats.bandwidth.by_format || {};

    const totalRequests = Object.values(requestsByFormat).reduce((sum, v) => sum + v, 0);
    const totalBandwidth = Object.values(bandwidthByFormat).reduce((sum, v) => sum + v, 0);

    // Combine all formats
    const allFormats = new Set([
      ...Object.keys(requestsByFormat),
      ...Object.keys(bandwidthByFormat),
    ]);

    return Array.from(allFormats)
      .map((format) => {
        const requests = requestsByFormat[format] || 0;
        const bandwidth = bandwidthByFormat[format] || 0;
        return {
          format,
          label: getFormatLabel(format),
          color: getFormatColor(format),
          requests,
          requestsPercent: totalRequests > 0 ? (requests / totalRequests) * 100 : 0,
          bandwidth,
          bandwidthPercent: totalBandwidth > 0 ? (bandwidth / totalBandwidth) * 100 : 0,
        };
      })
      .filter((f) => f.requests > 0 || f.bandwidth > 0)
      .sort((a, b) => b.requests - a.requests);
  });
</script>

{#if formatData.length > 0}
  <div class="space-y-3 text-xs">
    <!-- Requests Bar -->
    <div class="space-y-1">
      <div class="flex items-center justify-between text-base-content/60">
        <span>Requests</span>
        <span>{formatNumber(stats.requests.total_count)}</span>
      </div>
      <div class="flex h-3 rounded-full overflow-hidden bg-base-300">
        {#each formatData as format (format.format)}
          {#if format.requestsPercent > 0}
            <div
              class="transition-all duration-300 hover:opacity-80 relative group"
              style="width: {format.requestsPercent}%; background-color: {format.color}"
              title="{format.label}: {formatNumber(
                format.requests
              )} ({format.requestsPercent.toFixed(1)}%)"
            ></div>
          {/if}
        {/each}
      </div>
    </div>

    <!-- Bandwidth Bar -->
    <div class="space-y-1">
      <div class="flex items-center justify-between text-base-content/60">
        <span>Bandwidth</span>
        <span>{formatBytes(stats.bandwidth.total_bytes)}</span>
      </div>
      <div class="flex h-3 rounded-full overflow-hidden bg-base-300">
        {#each formatData as format (format.format)}
          {#if format.bandwidthPercent > 0}
            <div
              class="transition-all duration-300 hover:opacity-80 relative group"
              style="width: {format.bandwidthPercent}%; background-color: {format.color}"
              title="{format.label}: {formatBytes(
                format.bandwidth
              )} ({format.bandwidthPercent.toFixed(1)}%)"
            ></div>
          {/if}
        {/each}
      </div>
    </div>

    <!-- Legend -->
    <div class="flex flex-wrap gap-x-4 gap-y-1 pt-1">
      {#each formatData as format (format.format)}
        <div class="flex items-center gap-1.5">
          <div class="w-2 h-2 rounded-sm" style="background-color: {format.color}"></div>
          <span class="text-base-content/70">{format.label}</span>
          <span class="text-base-content/50">
            ({format.requestsPercent.toFixed(0)}%)
          </span>
        </div>
      {/each}
    </div>
  </div>
{/if}
