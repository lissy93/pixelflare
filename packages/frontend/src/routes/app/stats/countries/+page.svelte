<script lang="ts">
  import { untrack } from 'svelte';
  import { MapPin, AlertCircle, ArrowLeft } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { CountryTimelineData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Skeleton from '$lib/components/ui/Skeleton.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import TopCountriesSection from '$lib/components/stats/TopCountriesSection.svelte';
  import CountryTimelineChart from '$lib/components/stats/CountryTimelineChart.svelte';
  import WorldMap from '$lib/components/charts/WorldMap.svelte';
  import { loadUsageStats } from '$lib/utils/stats-loader';
  import { getCountryTimeline } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);
  let timeline = $state<CountryTimelineData[]>([]);

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const [{ currentStats, error }, timelineData] = await Promise.all([
        loadUsageStats(selectedPeriod),
        getCountryTimeline(selectedPeriod, 0, 10).catch((err) => {
          handleError(err, { operation: 'Load country timeline' });
          return [];
        }),
      ]);
      if (error) {
        loadError = true;
        stats = null;
        timeline = [];
      } else {
        stats = currentStats;
        timeline = timelineData;
      }
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      loadData();
    });
  });
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between">
      <div>
        <div class="flex items-center gap-3 mb-1">
          <a href="/app/stats" class="btn btn-ghost btn-sm btn-square">
            <ArrowLeft class="w-4 h-4" />
          </a>
          <h1 class="text-3xl font-bold">Geographic Analytics</h1>
        </div>
        <p class="text-base-content/60 ml-14">Country-level traffic analysis and trends</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <!-- Skeleton Loading State -->
    <div class="space-y-6">
      <Skeleton variant="card" />
      <Skeleton variant="card" />
      <Skeleton variant="card" />
    </div>
  {:else if loadError}
    <EmptyState
      icon={AlertCircle}
      title="Failed to load"
      description="There was an error loading geographic data. Please try again."
      actionText="Retry"
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else if !stats}
    <EmptyState
      icon={AlertCircle}
      title="No geographic data"
      description="No geographic data available for this period."
      showCard={true}
    />
  {:else}
    <!-- World Map -->
    <div class="card bg-base-200 shadow-sm mb-6">
      <div class="card-body">
        <h2 class="card-title mb-4">
          <MapPin class="w-5 h-5" />
          Global Distribution
        </h2>
        <WorldMap
          data={Object.entries(stats?.requests.by_country || {}).map(([name, value]) => ({
            name,
            value,
          }))}
          {loading}
          formatter={formatCompactNumber}
          height="450px"
        />
      </div>
    </div>

    <!-- Top Countries Table -->
    <TopCountriesSection {stats} {loading} />

    <!-- Country Timeline Chart -->
    <div class="mt-6">
      <CountryTimelineChart data={timeline} {loading} />
    </div>
  {/if}
</div>
