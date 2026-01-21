<script lang="ts">
  import { untrack } from 'svelte';
  import { Folder, AlertCircle, ArrowLeft } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { ImageFlowData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import TopAlbumsTable from '$lib/components/stats/TopAlbumsTable.svelte';
  import { loadUsageStats, loadImageFlows } from '$lib/utils/stats-loader';
  import { t, m } from '$lib/utils/language';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let stats = $state<UsageStatsResource | null>(null);
  let flowsData = $state<ImageFlowData[] | null>(null);

  const statsWithFlows = $derived.by(() => {
    if (!stats || !flowsData) return stats;
    return {
      ...stats,
      image_flow: flowsData,
    };
  });

  async function loadData() {
    loading = true;
    try {
      const [statsResult, flowsResult] = await Promise.all([
        loadUsageStats(selectedPeriod),
        loadImageFlows(selectedPeriod),
      ]);
      stats = statsResult.currentStats;
      flowsData = flowsResult.flows;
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
          <h1 class="text-3xl font-bold flex items-center gap-2">
            <Folder class="w-7 h-7" />
            {t(m.stats_chart_topAlbums)}
          </h1>
        </div>
        <p class="text-base-content/60 ml-14">Albums ranked by request volume</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <EmptyState
      loading={true}
      title="Loading albums..."
      description="Fetching album statistics"
      variant="info"
      showCard={true}
    />
  {:else if !statsWithFlows}
    <EmptyState
      icon={AlertCircle}
      title="No album data"
      description="No album request data available for this period."
      showCard={true}
    />
  {:else}
    <TopAlbumsTable stats={statsWithFlows} {loading} />
  {/if}
</div>
