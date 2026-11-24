<script lang="ts">
  import { untrack } from 'svelte';
  import { AlertCircle, ArrowLeft } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { ReferrerTimelineData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import TopReferrersSection from '$lib/components/stats/TopReferrersSection.svelte';
  import ReferrerTimelineChart from '$lib/components/stats/ReferrerTimelineChart.svelte';
  import { loadCurrentUsageStats } from '$lib/utils/stats-loader';
  import { getReferrerTimeline } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);
  let timeline = $state<ReferrerTimelineData[]>([]);

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const [{ currentStats, error }, timelineData] = await Promise.all([
        loadCurrentUsageStats(selectedPeriod, ['referrer']),
        getReferrerTimeline(selectedPeriod, 0, 25).catch((err) => {
          handleError(err, { operation: 'Load referrer timeline' });
          return [] as ReferrerTimelineData[];
        }),
      ]);
      if (error) {
        loadError = true;
        stats = null;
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
          <h1 class="text-3xl font-bold">Top Referrers</h1>
        </div>
        <p class="text-base-content/60 ml-14">Traffic sources and referrer analytics</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <EmptyState
      loading={true}
      title="Loading referrers..."
      description="Fetching referrer statistics"
      variant="info"
      showCard={true}
    />
  {:else if loadError}
    <EmptyState
      icon={AlertCircle}
      title="Failed to load referrer data"
      description="There was an error loading your referrer statistics. Please try again."
      actionText="Retry"
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else if !stats}
    <EmptyState
      icon={AlertCircle}
      title="No referrer data"
      description="No referrer data available for this period."
      showCard={true}
    />
  {:else}
    <TopReferrersSection limit={25} {stats} days={selectedPeriod} {loading} />

    <!-- Referrer Timeline Chart -->
    <div class="mt-6">
      <ReferrerTimelineChart data={timeline} {loading} />
    </div>
  {/if}
</div>
