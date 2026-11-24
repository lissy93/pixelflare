<script lang="ts">
  /**
   * TrafficDetail Component
   *
   * Requests, bandwidth and share of traffic for one country or referrer host, over time
   */

  import { untrack, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import {
    Activity,
    AlertCircle,
    ArrowLeft,
    ChartPie,
    ChartSpline,
    TrendingUp,
  } from '@lucide/svelte';
  import { ANALYTICS_DEFAULT_DAYS, ANALYTICS_MAX_DAYS } from '@pixflare/config';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import DualAxisChart from '$lib/components/charts/DualAxisChart.svelte';
  import MetricCard from '$lib/components/charts/MetricCard.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Skeleton from '$lib/components/ui/Skeleton.svelte';
  import { calculatePercentageChange, formatCompactNumber } from '$lib/utils/chart-helpers';
  import { handleError } from '$lib/utils/errors';
  import { formatBytes } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
  import { loadCurrentUsageStats } from '$lib/utils/stats-loader';

  interface DailyTraffic {
    date: string;
    requests: number;
    bandwidth_bytes: number;
  }

  const {
    title,
    subtitle,
    backHref,
    icon,
    loadTimeline,
    include = [],
    extra,
  }: {
    title: string;
    subtitle: string;
    backHref: string;
    icon: Snippet;
    loadTimeline: (days: number, offset: number) => Promise<DailyTraffic[]>;
    include?: string[];
    extra?: Snippet<[UsageStatsResource]>;
  } = $props();

  // Opens at the period the user was on, which links carry as ?days
  const linkedDays = Number(page.url.searchParams.get('days'));
  let selectedPeriod = $state(
    Number.isInteger(linkedDays) && linkedDays >= 1 && linkedDays <= ANALYTICS_MAX_DAYS
      ? linkedDays
      : ANALYTICS_DEFAULT_DAYS
  );

  let loading = $state(true);
  let loadError = $state(false);
  let timeline = $state<DailyTraffic[]>([]);
  let previous = $state({ requests: 0, bandwidth: 0 });
  let stats = $state<UsageStatsResource | null>(null);
  // Switching period mid-load would otherwise let the slower, older response win
  let latestLoad = 0;

  function sumTraffic(rows: DailyTraffic[]) {
    return rows.reduce(
      (sum, row) => ({
        requests: sum.requests + row.requests,
        bandwidth: sum.bandwidth + row.bandwidth_bytes,
      }),
      { requests: 0, bandwidth: 0 }
    );
  }

  // Any rise from zero would read as +100%, so there's no trend without a previous period
  const trend = (current: number, before: number) =>
    before > 0 ? calculatePercentageChange(current, before) : undefined;

  const percentOf = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

  const totals = $derived(sumTraffic(timeline));
  const requestShare = $derived(percentOf(totals.requests, stats?.requests.total_count ?? 0));
  const bandwidthShare = $derived(percentOf(totals.bandwidth, stats?.bandwidth.total_bytes ?? 0));

  const bandwidthLabel = $derived(t(m.stats_detail_bandwidth));
  const chartData = $derived(
    timeline.map((row) => ({
      date: row.date,
      requests: row.requests,
      bandwidth: row.bandwidth_bytes,
    }))
  );
  // The chart draws bandwidth as stacked bars per variant, so it goes in as a single series
  const bandwidthBars = $derived(
    timeline.map((row) => ({ date: row.date, variant: bandwidthLabel, bytes: row.bandwidth_bytes }))
  );

  /* This period's and the previous one's traffic, plus account totals for the share */
  async function loadData() {
    const load = ++latestLoad;
    const days = selectedPeriod;
    loading = true;
    loadError = false;
    try {
      const [current, before, usage] = await Promise.all([
        loadTimeline(days, 0),
        loadTimeline(days, days),
        loadCurrentUsageStats(days, include),
      ]);
      if (load !== latestLoad) return;
      timeline = current;
      previous = sumTraffic(before);
      stats = usage.currentStats;
      loadError = usage.error;
    } catch (err) {
      if (load !== latestLoad) return;
      handleError(err, { operation: 'Load traffic detail' });
      loadError = true;
    } finally {
      if (load === latestLoad) loading = false;
    }
  }

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      void loadData();
    });
  });
</script>

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <div class="mb-6">
    <div class="flex items-center justify-between gap-4">
      <div class="min-w-0">
        <div class="flex items-center gap-3 mb-1">
          <a
            href={backHref}
            class="btn btn-ghost btn-sm btn-square"
            aria-label={t(m.stats_detail_back)}
          >
            <ArrowLeft class="w-4 h-4" />
          </a>
          <h1 class="text-3xl font-bold flex items-center gap-2 min-w-0">
            {@render icon()}
            <span class="truncate" {title}>{title}</span>
          </h1>
        </div>
        <p class="text-base-content/60 ml-14">{subtitle}</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <div class="space-y-6">
      <Skeleton variant="card" />
      <Skeleton variant="card" />
    </div>
  {:else if loadError}
    <EmptyState
      icon={AlertCircle}
      title={t(m.stats_detail_loadFailed_title)}
      description={t(m.stats_detail_loadFailed_description)}
      actionText={t(m.stats_detail_retry)}
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else if timeline.length === 0}
    <EmptyState
      icon={ChartSpline}
      title={t(m.stats_detail_noData_title)}
      description={t(m.stats_detail_noData_description)}
      showCard={true}
    />
  {:else}
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <MetricCard
        icon={Activity}
        title={t(m.stats_metrics_totalRequests)}
        value={formatCompactNumber(totals.requests)}
        trend={trend(totals.requests, previous.requests)}
      />
      <MetricCard
        icon={TrendingUp}
        title={t(m.stats_metrics_totalBandwidth)}
        value={formatBytes(totals.bandwidth)}
        trend={trend(totals.bandwidth, previous.bandwidth)}
      />
      <MetricCard
        icon={ChartPie}
        title={t(m.stats_detail_share)}
        value={`${requestShare.toFixed(1)}%`}
        description={t(m.stats_detail_shareDescription, {
          percent: `${bandwidthShare.toFixed(1)}%`,
        })}
      />
    </div>

    <div class="card bg-base-200 shadow-sm mb-6">
      <div class="card-body">
        <h2 class="card-title mb-4">
          <ChartSpline class="w-5 h-5" />
          {t(m.stats_chart_traffic)}
        </h2>
        <DualAxisChart
          data={chartData}
          leftFormatter={formatCompactNumber}
          rightFormatter={formatBytes}
          variantData={bandwidthBars}
          days={selectedPeriod}
        />
      </div>
    </div>

    {#if extra && stats}
      {@render extra(stats)}
    {/if}
  {/if}
</div>
