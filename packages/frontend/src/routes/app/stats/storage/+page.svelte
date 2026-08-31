<script lang="ts">
  import { untrack } from 'svelte';
  import { AlertCircle, ArrowLeft, Image as ImageIcon, HardDrive, Scale } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import StorageGrowthChart from '$lib/components/stats/StorageGrowthChart.svelte';
  import MetricCard from '$lib/components/charts/MetricCard.svelte';
  import { loadCurrentUsageStats } from '$lib/utils/stats-loader';
  import { formatBytes } from '$lib/utils/format';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const { currentStats, error } = await loadCurrentUsageStats(selectedPeriod, []);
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

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      loadData();
    });
  });

  const byDay = $derived(stats?.storage.by_day ?? []);

  const avgFileSize = $derived.by(() => {
    const images = stats?.storage.total_images ?? 0;
    const bytes = stats?.storage.total_bytes ?? 0;
    return images > 0 ? formatBytes(Math.round(bytes / images)) : '—';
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
          <h1 class="text-3xl font-bold">Storage Growth</h1>
        </div>
        <p class="text-base-content/60 ml-14">Library size and image count over time</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loadError}
    <EmptyState
      icon={AlertCircle}
      title="Failed to load storage data"
      description="There was an error loading your storage statistics. Please try again."
      actionText="Retry"
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else}
    <!-- Summary cards (sourced live from images table, always accurate) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <MetricCard
        icon={ImageIcon}
        title="Total Images"
        value={String(stats?.storage.total_images ?? 0)}
        description="uploaded images"
        {loading}
      />
      <MetricCard
        icon={HardDrive}
        title="Storage Used"
        value={loading ? '—' : formatBytes(stats?.storage.total_bytes ?? 0)}
        description="across all images"
        {loading}
      />
      <MetricCard
        icon={Scale}
        title="Avg File Size"
        value={loading ? '—' : avgFileSize}
        description="per image"
        {loading}
      />
    </div>

    <!-- Growth chart -->
    <StorageGrowthChart data={byDay} {loading} />
  {/if}
</div>
