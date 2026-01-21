<script lang="ts">
  import { untrack } from 'svelte';
  import { Image, AlertCircle, ArrowLeft } from 'lucide-svelte';
  import type { ImageFlowData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import TopImagesTable from '$lib/components/charts/TopImagesTable.svelte';
  import { loadImageFlows, transformImageFlowToTableData } from '$lib/utils/stats-loader';
  import { t, m } from '$lib/utils/language';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let flowsData = $state<ImageFlowData[] | null>(null);

  const tableData = $derived(transformImageFlowToTableData(flowsData));

  async function loadData() {
    loading = true;
    try {
      const { flows } = await loadImageFlows(selectedPeriod);
      flowsData = flows;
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
            <Image class="w-7 h-7" />
            {t(m.stats_topImages)}
          </h1>
        </div>
        <p class="text-base-content/60 ml-14">Most requested images in your CDN</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <EmptyState
      loading={true}
      title="Loading images..."
      description="Fetching top image statistics"
      variant="info"
      showCard={true}
    />
  {:else if !flowsData || flowsData.length === 0}
    <EmptyState
      icon={AlertCircle}
      title="No image data"
      description="No image request data available for this period. Images will appear as they are accessed."
      showCard={true}
    />
  {:else}
    <div class="card bg-base-200 shadow-sm">
      <div class="card-body">
        <TopImagesTable
          title={t(m.stats_topImages)}
          data={tableData}
          {loading}
          days={selectedPeriod}
          showHeader={false}
        />
      </div>
    </div>
  {/if}
</div>
