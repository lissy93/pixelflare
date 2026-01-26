<script lang="ts">
  import { untrack } from 'svelte';
  import { AlertCircle, ArrowLeft, Calendar } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { ReferrerTimelineData, CountryTimelineData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Skeleton from '$lib/components/ui/Skeleton.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import CalendarHeatmap from '$lib/components/charts/CalendarHeatmap.svelte';
  import StackedBarChart from '$lib/components/stats/StackedBarChart.svelte';
  import { loadUsageStats } from '$lib/utils/stats-loader';
  import { getReferrerTimeline, getCountryTimeline } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';

  type HeatmapMetric = 'requests' | 'bandwidth';
  type BarDimension = 'variants' | 'countries' | 'referrers';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);

  // Heatmap state
  let heatmapMetric = $state<HeatmapMetric>('requests');

  // Stacked bar chart state
  let barDimension = $state<BarDimension>('variants');
  let referrerTimeline = $state<ReferrerTimelineData[]>([]);
  let countryTimeline = $state<CountryTimelineData[]>([]);
  let timelineLoading = $state(false);

  // Heatmap data
  const heatmapData = $derived.by(() => {
    if (!stats) return [];

    if (heatmapMetric === 'requests') {
      return (stats.requests.by_day || []).map((d) => ({
        date: d.date,
        value: d.count,
      }));
    } else {
      return (stats.bandwidth.by_day || []).map((d) => ({
        date: d.date,
        value: d.bytes,
      }));
    }
  });

  const heatmapFormatter = $derived(
    heatmapMetric === 'requests' ? formatCompactNumber : formatBytes
  );

  // Calculate dynamic height based on data range
  const heatmapHeight = $derived.by(() => {
    if (!heatmapData || heatmapData.length === 0) return '200px';

    const dates = heatmapData.map((d) => new Date(d.date));
    const minYear = Math.min(...dates.map((d) => d.getFullYear()));
    const maxYear = Math.max(...dates.map((d) => d.getFullYear()));
    const yearCount = maxYear - minYear + 1;

    return `${Math.max(200, yearCount * 180)}px`;
  });

  // Bar chart data based on selected dimension
  const barChartData = $derived.by(() => {
    if (barDimension === 'variants') {
      return {
        variantData: stats?.bandwidth.by_variant_by_day || [],
        timelineData: undefined,
      };
    } else if (barDimension === 'countries') {
      return {
        variantData: undefined,
        timelineData: countryTimeline.map((d) => ({
          date: d.date,
          dimension: d.country_code,
          value: d.requests,
        })),
      };
    } else {
      // referrers
      return {
        variantData: undefined,
        timelineData: referrerTimeline.map((d) => ({
          date: d.date,
          dimension: d.domain,
          value: d.requests,
        })),
      };
    }
  });

  const barChartTitle = $derived.by(() => {
    const titleMap = {
      variants: 'Bandwidth by Variant',
      countries: 'Requests by Country',
      referrers: 'Requests by Referrer',
    };
    return titleMap[barDimension];
  });

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const { currentStats, error } = await loadUsageStats(selectedPeriod);
      if (error) {
        loadError = true;
        stats = null;
      } else {
        stats = currentStats;
      }
    } finally {
      loading = false;
    }
  }

  async function loadTimelineData(dimension: BarDimension) {
    if (dimension === 'variants') return; // Variants data comes from stats directly

    timelineLoading = true;
    try {
      if (dimension === 'countries' && countryTimeline.length === 0) {
        const data = await getCountryTimeline(selectedPeriod, 0, 10).catch((err) => {
          handleError(err, { operation: 'Load country timeline' });
          return [];
        });
        countryTimeline = data;
      } else if (dimension === 'referrers' && referrerTimeline.length === 0) {
        const data = await getReferrerTimeline(selectedPeriod, 0, 10).catch((err) => {
          handleError(err, { operation: 'Load referrer timeline' });
          return [];
        });
        referrerTimeline = data;
      }
    } finally {
      timelineLoading = false;
    }
  }

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      loadData();
      // Reset timeline data when period changes
      referrerTimeline = [];
      countryTimeline = [];
    });
  });

  $effect(() => {
    void barDimension;
    untrack(() => {
      loadTimelineData(barDimension);
    });
  });

  const heatmapOptions = [
    { value: 'requests' as const, label: 'Requests' },
    { value: 'bandwidth' as const, label: 'Bandwidth' },
  ];

  const barDimensionOptions = [
    { value: 'variants' as const, label: 'Variants' },
    { value: 'countries' as const, label: 'Countries' },
    { value: 'referrers' as const, label: 'Referrers' },
  ];
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between flex-col md:flex-row">
      <div>
        <div class="flex items-center gap-3 mb-1">
          <a href="/app/stats" class="btn btn-ghost btn-sm btn-square">
            <ArrowLeft class="w-4 h-4" />
          </a>
          <h1 class="text-3xl font-bold">Request Analytics</h1>
        </div>
        <p class="text-base-content/60 ml-14">Historical request and bandwidth trends</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <!-- Skeleton Loading State -->
    <div class="space-y-6">
      <Skeleton variant="card" />
      <Skeleton variant="card" />
    </div>
  {:else if loadError}
    <EmptyState
      icon={AlertCircle}
      title="Failed to load"
      description="There was an error loading request analytics. Please try again."
      actionText="Retry"
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else if !stats}
    <EmptyState
      icon={AlertCircle}
      title="No data available"
      description="No request data available for this period."
      showCard={true}
    />
  {:else}
    <!-- Calendar Heatmap -->
    <div class="card bg-base-200 shadow-sm mb-6">
      <div class="card-body">
        <div class="flex items-center justify-between mb-4">
          <h2 class="card-title">
            <Calendar class="w-5 h-5" />
            Daily Activity
          </h2>
          <SegmentedControl options={heatmapOptions} bind:value={heatmapMetric} />
        </div>

        <CalendarHeatmap
          data={heatmapData}
          {loading}
          formatter={heatmapFormatter}
          height={heatmapHeight}
        />
      </div>
    </div>

    <!-- Stacked Bar Chart -->
    <StackedBarChart
      dimensionType={barDimension}
      variantData={barChartData.variantData}
      timelineData={barChartData.timelineData}
      loading={timelineLoading}
      title={barChartTitle}
      segmentedControl={barDimensionOptions}
      bind:selectedDimension={barDimension}
    />
  {/if}
</div>
