<script lang="ts">
  /**
   * BandwidthEfficiencyCard Component
   *
   * Pie chart showing bandwidth distribution:
   * - Original/unoptimized
   * - Each preset variant (w128, w256, etc.)
   * - All custom variants grouped as "Custom Variants"
   */

  import { PieChart, ArrowRight } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatBytes } from '$lib/utils/format';
  import { classifyVariants, getVariantLabel } from '$lib/utils/variant-helpers';
  import DonutChart from '$lib/components/charts/DonutChart.svelte';
  import { getChartColorPalette } from '$lib/utils/echarts-theme';

  const {
    stats,
    loading = false,
  }: {
    stats: UsageStatsResource | null;
    loading?: boolean;
  } = $props();

  const classification = $derived(classifyVariants(stats));
  const colors = $derived(getChartColorPalette());

  // Build chart data: original + each preset + grouped custom variants
  const chartData = $derived.by(() => {
    if (classification.all.length === 0) return [];

    const data: Array<{ name: string; value: number }> = [];

    // Add original variant if it exists
    const original = classification.all.find((v) => v.name === 'original');
    if (original && original.bandwidth > 0) {
      data.push({
        name: 'Original',
        value: original.bandwidth,
      });
    }

    // Add each preset variant
    for (const preset of classification.presets) {
      if (preset.name !== 'original' && preset.bandwidth > 0) {
        data.push({
          name: getVariantLabel(preset.name),
          value: preset.bandwidth,
        });
      }
    }

    // Group all custom variants together
    const customTotal = classification.dynamic.reduce((sum, v) => sum + v.bandwidth, 0);
    if (customTotal > 0) {
      data.push({
        name: `Custom Variants (${classification.dynamic.length})`,
        value: customTotal,
      });
    }

    return data.sort((a, b) => b.value - a.value);
  });
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title flex items-center gap-2">
        <PieChart class="w-5 h-5" />
        Bandwidth Efficiency
      </h2>
      <a href="/app/stats/variants" class="btn btn-ghost btn-sm">
        View All
        <ArrowRight class="w-4 h-4" />
      </a>
    </div>

    {#if loading}
      <div class="flex items-center justify-center" style="height: 300px;">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if chartData.length === 0}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <PieChart class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No variant data available yet</p>
      </div>
    {:else}
      <DonutChart data={chartData} {loading} formatter={formatBytes} height="300px" />

      <!-- Legend -->
      <div class="mt-4 space-y-2">
        {#each chartData.slice(0, 5) as item, index}
          {@const percentage = (item.value / chartData.reduce((sum, d) => sum + d.value, 0)) * 100}
          <div class="flex items-center justify-between text-sm">
            <div class="flex items-center gap-2">
              <div
                class="w-3 h-3 rounded-sm shrink-0"
                style="background-color: {colors[index % colors.length]}"
              ></div>
              <span class="truncate">{item.name}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs text-base-content/60">
                {formatBytes(item.value)}
              </span>
              <span class="text-xs text-base-content/50 w-12 text-right">
                {percentage.toFixed(1)}%
              </span>
            </div>
          </div>
        {/each}
        {#if chartData.length > 5}
          <div class="text-xs text-base-content/50 text-center pt-2">
            +{chartData.length - 5} more
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
