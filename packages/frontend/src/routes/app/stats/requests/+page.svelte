<script lang="ts">
  import { untrack } from 'svelte';
  import { AlertCircle, ArrowLeft, Calendar } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { ReferrerTimelineData, CountryTimelineData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Skeleton from '$lib/components/ui/Skeleton.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import CalendarHeatmap from '$lib/components/charts/CalendarHeatmap.svelte';
  import StackedBarChart from '$lib/components/stats/StackedBarChart.svelte';
  import { loadCurrentUsageStats } from '$lib/utils/stats-loader';
  import {
    getReferrerTimeline,
    getCountryTimeline,
    getUserUsageStatsSimple,
  } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';
  import { requestManager } from '$lib/utils/request-utils';

  type HeatmapMetric = 'requests' | 'bandwidth';
  type BarDimension = 'totals' | 'variants' | 'formats' | 'countries' | 'referrers';
  type BarMetric = 'requests' | 'bandwidth';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);

  // Separate state for all-time heatmap data
  let allTimeData = $state<UsageStatsResource | null>(null);
  let heatmapLoading = $state(true);
  let heatmapLoadError = $state(false);

  // Heatmap state
  let heatmapMetric = $state<HeatmapMetric>('requests');

  // Stacked bar chart state
  let barDimension = $state<BarDimension>('totals');
  let barMetric = $state<BarMetric>('bandwidth');
  let referrerTimeline = $state<ReferrerTimelineData[]>([]);
  let countryTimeline = $state<CountryTimelineData[]>([]);
  let timelineLoading = $state(false);

  // Heatmap data - uses all-time data independent of period selector
  const heatmapData = $derived.by(() => {
    if (!allTimeData) return [];

    if (heatmapMetric === 'requests') {
      return (allTimeData.requests.by_day || []).map((d) => ({
        date: d.date,
        value: d.count,
      }));
    } else {
      return (allTimeData.bandwidth.by_day || []).map((d) => ({
        date: d.date,
        value: d.bytes,
      }));
    }
  });

  const heatmapFormatter = $derived(
    heatmapMetric === 'requests' ? formatCompactNumber : formatBytes
  );

  const heatmapLabel = $derived(heatmapMetric === 'requests' ? 'requests' : '');

  // Calculate dynamic height based on data range
  const heatmapHeight = $derived.by(() => {
    if (!heatmapData || heatmapData.length === 0) return '200px';

    const dates = heatmapData.map((d) => new Date(d.date));
    const minYear = Math.min(...dates.map((d) => d.getFullYear()));
    const maxYear = Math.max(...dates.map((d) => d.getFullYear()));
    const yearCount = maxYear - minYear + 1;

    return `${Math.max(200, yearCount * 180)}px`;
  });

  // Bar chart data based on selected dimension and metric
  const barChartData = $derived.by(() => {
    if (barDimension === 'totals') {
      if (barMetric === 'bandwidth') {
        return {
          variantData: undefined,
          timelineData: (stats?.bandwidth.by_day || []).map((d) => ({
            date: d.date,
            dimension: 'Total Bandwidth',
            value: d.bytes,
          })),
        };
      } else {
        return {
          variantData: undefined,
          timelineData: (stats?.requests.by_day || []).map((d) => ({
            date: d.date,
            dimension: 'Total Requests',
            value: d.count,
          })),
        };
      }
    } else if (barDimension === 'variants') {
      if (barMetric === 'bandwidth') {
        return {
          variantData: (stats?.bandwidth.by_variant_by_day || []).map((d) => ({
            date: d.date,
            variant: d.variant,
            bytes: d.bytes,
          })),
          timelineData: undefined,
        };
      } else {
        return {
          variantData: (stats?.requests.by_variant_by_day || []).map((d) => ({
            date: d.date,
            variant: d.variant,
            bytes: d.count,
          })),
          timelineData: undefined,
        };
      }
    } else if (barDimension === 'formats') {
      if (barMetric === 'bandwidth') {
        return {
          variantData: (stats?.bandwidth.by_format_by_day || []).map((d) => ({
            date: d.date,
            variant: d.format,
            bytes: d.bytes,
          })),
          timelineData: undefined,
        };
      } else {
        return {
          variantData: (stats?.requests.by_format_by_day || []).map((d) => ({
            date: d.date,
            variant: d.format,
            bytes: d.count,
          })),
          timelineData: undefined,
        };
      }
    } else if (barDimension === 'countries') {
      return {
        variantData: undefined,
        timelineData: countryTimeline.map((d) => ({
          date: d.date,
          dimension: d.country_code,
          value: barMetric === 'bandwidth' ? d.bandwidth_bytes : d.requests,
        })),
      };
    } else {
      return {
        variantData: undefined,
        timelineData: referrerTimeline.map((d) => ({
          date: d.date,
          dimension: d.domain,
          value: barMetric === 'bandwidth' ? d.bandwidth_bytes : d.requests,
        })),
      };
    }
  });

  const barChartTitle = $derived.by(() => {
    const metricLabel = barMetric === 'bandwidth' ? 'Bandwidth' : 'Requests';
    const titleMap = {
      totals: `Total ${metricLabel}`,
      variants: `${metricLabel} by Variant`,
      formats: `${metricLabel} by Format`,
      countries: `${metricLabel} by Country`,
      referrers: `${metricLabel} by Referrer`,
    };
    return titleMap[barDimension];
  });

  async function loadAllTimeData() {
    heatmapLoading = true;
    heatmapLoadError = false;
    try {
      const data = await requestManager.request('usage-stats-alltime-simple', () =>
        getUserUsageStatsSimple(9999, 0)
      );
      allTimeData = data;
    } catch (err) {
      handleError(err, { operation: 'Load all-time stats' });
      heatmapLoadError = true;
      allTimeData = null;
    } finally {
      heatmapLoading = false;
    }
  }

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const { currentStats, error } = await loadCurrentUsageStats(selectedPeriod, [
        'variant',
        'format',
      ]);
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
    // Variants and formats data come from stats directly
    if (dimension === 'variants' || dimension === 'formats') return;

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

  // Load all-time data once on mount for heatmap
  $effect(() => {
    loadAllTimeData();
  });

  // Load period-filtered data for bar chart when period changes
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

  const barMetricOptions = [
    { value: 'bandwidth' as const, label: 'Bandwidth' },
    { value: 'requests' as const, label: 'Requests' },
  ];

  const barDimensionOptions = [
    { value: 'totals' as const, label: 'Totals' },
    { value: 'variants' as const, label: 'Variants' },
    { value: 'formats' as const, label: 'Formats' },
    { value: 'countries' as const, label: 'Countries' },
    { value: 'referrers' as const, label: 'Referrers' },
  ];
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center gap-3 mb-1">
      <a href="/app/stats" class="btn btn-ghost btn-sm btn-square">
        <ArrowLeft class="w-4 h-4" />
      </a>
      <h1 class="text-3xl font-bold">Request Analytics</h1>
    </div>
    <p class="text-base-content/60 ml-14">Historical request and bandwidth trends</p>
  </div>

  <!-- Calendar Heatmap - Shows all-time data -->
  <div class="card bg-base-200 shadow-sm mb-6">
    <div class="card-body">
      <div class="flex items-center justify-between mb-4">
        <h2 class="card-title">
          <Calendar class="w-5 h-5" />
          Daily Activity (All Time)
        </h2>
        <SegmentedControl options={heatmapOptions} bind:value={heatmapMetric} />
      </div>

      {#if heatmapLoadError}
        <EmptyState
          icon={AlertCircle}
          title="Failed to load calendar data"
          description="There was an error loading the calendar heatmap. Please try again."
          actionText="Retry"
          actionOnClick={loadAllTimeData}
          variant="error"
          showCard={false}
        />
      {:else}
        <CalendarHeatmap
          data={heatmapData}
          loading={heatmapLoading}
          formatter={heatmapFormatter}
          label={heatmapLabel}
          height={heatmapHeight}
        />
      {/if}
    </div>
  </div>

  <!-- Period Selector for Bar Chart -->
  <div class="flex justify-end mb-4">
    <PeriodSelector bind:selectedPeriod />
  </div>

  <!-- Stacked Bar Chart - Filtered by period -->
  {#if loading}
    <Skeleton variant="card" />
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
    <StackedBarChart
      dimensionType={barDimension}
      variantData={barChartData.variantData}
      timelineData={barChartData.timelineData}
      loading={timelineLoading}
      title={barChartTitle}
      metric={barMetric}
      metricControl={barMetricOptions}
      bind:selectedMetric={barMetric}
      segmentedControl={barDimensionOptions}
      bind:selectedDimension={barDimension}
    />
  {/if}
</div>
