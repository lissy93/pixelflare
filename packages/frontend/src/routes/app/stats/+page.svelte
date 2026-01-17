<script lang="ts">
  import { untrack } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { slide } from 'svelte/transition';
  import { BarChart3, ChevronDown, AlertCircle, Clock } from 'lucide-svelte';
  import { PAGINATION } from '@pixflare/config';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { getUserUsageStats, getImage, getImageFlows, type ImageFlowData } from '$lib/api/client';
  import { requestManager } from '$lib/utils/request-utils';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import MetricsOverview from '$lib/components/stats/MetricsOverview.svelte';
  import TrafficChart from '$lib/components/stats/TrafficChart.svelte';
  import GeographicDistribution from '$lib/components/stats/GeographicDistribution.svelte';
  import TopImagesSection from '$lib/components/stats/TopImagesSection.svelte';
  import TopReferrersSection from '$lib/components/stats/TopReferrersSection.svelte';
  import TopAlbumsTable from '$lib/components/stats/TopAlbumsTable.svelte';
  import VariantBandwidthChart from '$lib/components/stats/VariantBandwidthChart.svelte';
  import BandwidthEfficiency from '$lib/components/stats/BandwidthEfficiency.svelte';
  import RequestsFlowDiagram from '$lib/components/stats/RequestsFlowDiagram.svelte';

  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);
  let previousStats = $state<UsageStatsResource | null>(null);
  let selectedPeriod = $state(30);
  let topImagesCount = $state(25);
  let showMoreExpanded = $state(false);
  let _cdnHost = $state<string>(import.meta.env.VITE_CDN_PUBLIC_HOST);
  let flowsData = $state<ImageFlowData[] | null>(null);
  let flowsLoading = $state(false);

  const hasEnoughData = $derived(stats?.requests?.by_day && stats.requests.by_day.length >= 5);

  const daysUntilEnoughData = $derived(() => {
    if (!stats?.requests?.by_day) return 7;
    return Math.max(0, 7 - stats.requests.by_day.length);
  });

  // Transform image flow data for the table (shared by multiple components)
  const tableData = $derived.by(() => {
    if (!flowsData || flowsData.length === 0) return [];
    const imageMap = new Map<
      string,
      {
        imageId: string;
        owner: string;
        album: string;
        filename: string;
        tags: string[];
        totalRequests: number;
        totalBandwidth: number;
        variantBreakdown: Record<string, number>;
        countryBreakdown: Record<string, number>;
      }
    >();

    for (const row of flowsData) {
      const existing = imageMap.get(row.image_id);
      const variant = row.variant || 'original';

      if (existing) {
        existing.totalRequests += row.requests;
        existing.variantBreakdown[variant] =
          (existing.variantBreakdown[variant] || 0) + row.requests;
      } else {
        imageMap.set(row.image_id, {
          imageId: row.image_id,
          owner: row.owner,
          album: row.album_slug,
          filename: row.filename,
          tags: [],
          totalRequests: row.requests,
          totalBandwidth: 0,
          variantBreakdown: { [variant]: row.requests },
          countryBreakdown: {},
        });
      }
    }

    return Array.from(imageMap.values())
      .sort((a, b) => b.totalRequests - a.totalRequests)
      .map((row) => ({
        ...row,
        requestsByDay: [] as Array<{ date: string; value: number }>,
      }));
  });

  // Create stats object with flows for RequestsFlowDiagram
  const statsWithFlows = $derived.by(() => {
    if (!stats || !flowsData) return stats;
    return {
      ...stats,
      image_flow: flowsData,
    };
  });

  async function loadStats() {
    loading = true;
    loadError = false;
    try {
      const [currentStats, prevStats] = await Promise.all([
        requestManager.request(`usage-stats-${selectedPeriod}-0`, () =>
          getUserUsageStats(selectedPeriod, 0)
        ),
        requestManager
          .request(`usage-stats-${selectedPeriod}-${selectedPeriod}`, () =>
            getUserUsageStats(selectedPeriod, selectedPeriod)
          )
          .catch((err) => {
            handleError(err, { operation: 'Load previous period stats' });
            return null;
          }),
      ]);
      stats = currentStats;
      previousStats = prevStats;
    } catch (err) {
      handleError(err, { operation: 'Load usage stats' });
      loadError = true;
      stats = null;
      previousStats = null;
    } finally {
      loading = false;
    }
  }

  async function loadFlows() {
    if (flowsLoading) return;

    flowsLoading = true;
    try {
      const flows = await requestManager.request(
        `image-flows-${selectedPeriod}-0-${PAGINATION.MAX_LIMIT}`,
        () => getImageFlows(selectedPeriod, 0, PAGINATION.MAX_LIMIT)
      );
      flowsData = flows;

      // Extract CDN host from first flow if available (non-blocking)
      if (flows?.[0]) {
        getImage(flows[0].image_id)
          .then((img) => {
            if (img?.urls?.default) _cdnHost = new URL(img.urls.default).host;
          })
          .catch((err) => handleError(err, { operation: 'Extract CDN host from image' }));
      }
    } catch (err) {
      handleError(err, { operation: 'Load image flows' });
      flowsData = null;
    } finally {
      flowsLoading = false;
    }
  }

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      loadStats();
      // Reset flows when period changes
      flowsData = null;
    });
  });

  // Lazy load flows only when Show More expands
  $effect(() => {
    if (showMoreExpanded && !flowsData && !flowsLoading) {
      untrack(() => {
        loadFlows();
      });
    }
  });

  // Translations
  const title = $derived.by(() => t(m.stats_title));
  const subtitle = $derived.by(() => t(m.stats_subtitle));
  const notEnabledTitle = $derived.by(() => t(m.stats_notEnabled_title));
  const notEnabledDescription = $derived.by(() => t(m.stats_notEnabled_description));
  const period7days = $derived.by(() => t(m.stats_period_days7));
  const period30days = $derived.by(() => t(m.stats_period_days30));
  const period90days = $derived.by(() => t(m.stats_period_days90));
  const showLess = $derived.by(() => t(m.stats_action_showLess));
  const showMore = $derived.by(() => t(m.stats_action_showMore));
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold">{title}</h1>
        <p class="text-base-content/60 mt-1">{subtitle}</p>
      </div>

      <div class="join join-horizontal">
        <button
          class="btn btn-sm join-item {selectedPeriod === 7 ? 'btn-primary' : ''}"
          onclick={() => (selectedPeriod = 7)}
        >
          {period7days}
        </button>
        <button
          class="btn btn-sm join-item {selectedPeriod === 30 ? 'btn-primary' : ''}"
          onclick={() => (selectedPeriod = 30)}
        >
          {period30days}
        </button>
        <button
          class="btn btn-sm join-item {selectedPeriod === 90 ? 'btn-primary' : ''}"
          onclick={() => (selectedPeriod = 90)}
        >
          {period90days}
        </button>
      </div>
    </div>
  </div>

  {#if loading}
    <EmptyState
      loading={true}
      title={t(m.stats_loadingAnalytics)}
      description="Fetching your usage statistics"
      variant="info"
      showCard={true}
    />
  {:else if loadError}
    <EmptyState
      icon={AlertCircle}
      title={t(m.stats_failedToLoad)}
      description="There was an error loading your analytics data. Please try again."
      actionText="Retry"
      actionOnClick={loadStats}
      variant="error"
      showCard={true}
    />
  {:else if !stats?.enabled}
    <EmptyState
      icon={BarChart3}
      title={notEnabledTitle}
      description={notEnabledDescription}
      showCard={true}
    />
  {:else if !hasEnoughData}
    <EmptyState
      icon={Clock}
      title={t(m.stats_waitingForData)}
      description="Your analytics are set up and collecting data. But we need at least a week of data to show you your trends. Check back in {daysUntilEnoughData()} days."
      variant="info"
      showCard={true}
    />
  {:else}
    <!-- Key Metrics Overview -->
    <MetricsOverview {stats} {previousStats} {loading} />

    <!-- Traffic and Geographic Distribution -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
      <TrafficChart {stats} {loading} days={selectedPeriod} />
      <GeographicDistribution {stats} {loading} />
    </div>

    <!-- Show More Button -->
    <div class="mb-6">
      <button class="btn btn-block" onclick={() => (showMoreExpanded = !showMoreExpanded)}>
        <span>{showMoreExpanded ? showLess : showMore}</span>
        <ChevronDown class="w-4 h-4 transition-transform {showMoreExpanded ? 'rotate-180' : ''}" />
      </button>
    </div>

    {#if showMoreExpanded}
      <div transition:slide={{ duration: 300 }}>
        <!-- Top Images Table -->
        <TopImagesSection {tableData} {selectedPeriod} loading={flowsLoading} />

        <!-- Top Referrers -->
        <TopReferrersSection {stats} {loading} />

        <!-- Top Albums Table -->
        <TopAlbumsTable stats={statsWithFlows} loading={loading || flowsLoading} />

        <!-- Bandwidth variant stats -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <VariantBandwidthChart {stats} {loading} />
          <div class="col-span-1 md:col-span-3">
            <BandwidthEfficiency stats={statsWithFlows} loading={loading || flowsLoading} />
          </div>
        </div>

        <!-- Requests Flow Diagram -->
        <RequestsFlowDiagram stats={statsWithFlows} loading={flowsLoading} bind:topImagesCount />
      </div>
    {/if}
  {/if}
</div>
