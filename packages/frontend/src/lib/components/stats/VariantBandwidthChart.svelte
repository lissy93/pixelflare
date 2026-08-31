<script lang="ts">
  /**
   * VariantBandwidthChart Component
   *
   * Donut chart showing bandwidth distribution across variants (original, w128, w256, etc.).
   */

  import { PieChart } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatBytes } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
  import DonutChart from '$lib/components/charts/DonutChart.svelte';

  const {
    stats,
    loading = false,
  }: {
    stats: UsageStatsResource | null;
    loading?: boolean;
  } = $props();

  const original = $derived.by(() => t(m.stats_variant_original));

  // Aggregate bandwidth by variant
  const bandwidthByVariant = $derived.by(() => {
    if (!stats?.bandwidth.by_variant_by_day || stats.bandwidth.by_variant_by_day.length === 0) {
      return [];
    }

    const variantTotals = new Map<string, number>();
    for (const item of stats.bandwidth.by_variant_by_day) {
      const current = variantTotals.get(item.variant) || 0;
      variantTotals.set(item.variant, current + item.bytes);
    }

    return Array.from(variantTotals.entries())
      .map(([name, value]) => ({
        name: !name || name === 'original' ? original : name,
        value,
      }))
      .sort((a, b) => b.value - a.value);
  });

  const title = $derived.by(() => t(m.stats_chart_bandwidthVariant));
  const noData = $derived.by(() => t(m.stats_empty_noVariantData));
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title flex items-center gap-2 mb-4">
      <PieChart class="w-5 h-5" />
      {title}
    </h2>

    {#if bandwidthByVariant.length === 0}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">{noData}</p>
      </div>
    {:else}
      <DonutChart data={bandwidthByVariant} {loading} formatter={formatBytes} height="128px" />
    {/if}
  </div>
</div>
