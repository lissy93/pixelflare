<script lang="ts">
  import { untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { MapPin, AlertCircle, ArrowLeft } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { CountryTimelineData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Skeleton from '$lib/components/ui/Skeleton.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import TopCountriesSection from '$lib/components/stats/TopCountriesSection.svelte';
  import CountryTimelineChart from '$lib/components/stats/CountryTimelineChart.svelte';
  import WorldMap from '$lib/components/charts/WorldMap.svelte';
  import { countryStatsHref, loadCurrentUsageStats } from '$lib/utils/stats-loader';
  import { getCountryTimeline } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';

  type MapMetric = 'requests' | 'bandwidth';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);
  let timeline = $state<CountryTimelineData[]>([]);
  let mapMetric = $state<MapMetric>('requests');

  const metricOptions = [
    { value: 'requests' as const, label: 'Requests' },
    { value: 'bandwidth' as const, label: 'Bandwidth' },
  ];

  // Derive map data from appropriate source based on selected metric.
  // Requests: use the by_country aggregate from stats.
  // Bandwidth: aggregate bandwidth_bytes from the timeline by country code.
  const mapData = $derived.by(() => {
    if (mapMetric === 'requests') {
      return Object.entries(stats?.requests.by_country || {}).map(([name, value]) => ({
        name,
        value,
      }));
    }
    // Sum bandwidth_bytes from timeline per country
    const byCountry = new Map<string, number>();
    for (const row of timeline) {
      byCountry.set(row.country_code, (byCountry.get(row.country_code) || 0) + row.bandwidth_bytes);
    }
    return Array.from(byCountry.entries()).map(([name, value]) => ({ name, value }));
  });

  const mapFormatter = $derived(mapMetric === 'bandwidth' ? formatBytes : formatCompactNumber);
  const mapLabel = $derived(mapMetric === 'bandwidth' ? '' : 'requests');

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const [{ currentStats, error }, timelineData] = await Promise.all([
        loadCurrentUsageStats(selectedPeriod, ['country']),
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
        <div class="flex items-center justify-between mb-4">
          <h2 class="card-title">
            <MapPin class="w-5 h-5" />
            Global Distribution
          </h2>
          <SegmentedControl options={metricOptions} bind:value={mapMetric} />
        </div>
        <WorldMap
          data={mapData}
          {loading}
          formatter={mapFormatter}
          label={mapLabel}
          height="450px"
          onSelect={(code) => void goto(countryStatsHref(code, selectedPeriod))}
        />
      </div>
    </div>

    <!-- Top Countries Table -->
    <TopCountriesSection {stats} days={selectedPeriod} {loading} />

    <!-- Country Timeline Chart -->
    <div class="mt-6">
      <CountryTimelineChart data={timeline} {loading} metric={mapMetric} />
    </div>
  {/if}
</div>
