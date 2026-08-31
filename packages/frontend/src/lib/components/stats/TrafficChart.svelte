<script lang="ts">
  /**
   * TrafficChart Component
   *
   * Dual-axis chart showing requests and bandwidth usage over time.
   */

  import { ChartSpline, ArrowRight } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatBytes } from '$lib/utils/format';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';
  import DualAxisChart from '$lib/components/charts/DualAxisChart.svelte';

  const {
    stats,
    loading = false,
    days,
    showViewAll = false,
  }: {
    stats: UsageStatsResource | null;
    loading?: boolean;
    days?: number;
    showViewAll?: boolean;
  } = $props();

  // Transform data for dual-axis chart
  const trafficData = $derived.by(() => {
    if (!stats?.bandwidth.by_day || !stats?.requests.by_day) return [];
    const bandwidthByDay = new Map(stats.bandwidth.by_day.map((d) => [d.date, d.bytes]));
    const requestsByDay = new Map(stats.requests.by_day.map((d) => [d.date, d.count]));

    const allDates = Array.from(
      new Set([
        ...stats.bandwidth.by_day.map((d) => d.date),
        ...stats.requests.by_day.map((d) => d.date),
      ])
    );

    return allDates.map((date) => ({
      date,
      requests: requestsByDay.get(date) || 0,
      bandwidth: bandwidthByDay.get(date) || 0,
    }));
  });

  const title = $derived.by(() => t(m.stats_chart_traffic));
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title">
        <ChartSpline class="w-5 h-5" />
        {title}
      </h2>
      {#if showViewAll}
        <a href="/app/stats/requests" class="btn btn-ghost btn-sm">
          View All
          <ArrowRight class="w-4 h-4" />
        </a>
      {/if}
    </div>

    <DualAxisChart
      data={trafficData}
      {loading}
      leftFormatter={formatCompactNumber}
      rightFormatter={formatBytes}
      variantData={stats?.bandwidth.by_variant_by_day}
      {days}
    />
  </div>
</div>
