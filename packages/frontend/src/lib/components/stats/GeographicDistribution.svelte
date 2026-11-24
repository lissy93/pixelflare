<script lang="ts">
  /**
   * GeographicDistribution Component
   *
   * World map showing requests by country.
   */

  import { goto } from '$app/navigation';
  import { Map as MapIcon, ArrowRight } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';
  import { countryStatsHref } from '$lib/utils/stats-loader';
  import WorldMap from '$lib/components/charts/WorldMap.svelte';

  const {
    stats,
    days,
    loading = false,
  }: {
    stats: UsageStatsResource | null;
    days: number;
    loading?: boolean;
  } = $props();

  const title = $derived.by(() => t(m.stats_chart_geography));
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title flex items-center gap-2">
        <MapIcon class="w-5 h-5" />
        {title}
      </h2>
      <a href="/app/stats/countries" class="btn btn-ghost btn-sm">
        View All
        <ArrowRight class="w-4 h-4" />
      </a>
    </div>

    <WorldMap
      data={Object.entries(stats?.requests.by_country || {}).map(([name, value]) => ({
        name,
        value,
      }))}
      {loading}
      formatter={formatCompactNumber}
      onSelect={(code) => void goto(countryStatsHref(code, days))}
    />
  </div>
</div>
