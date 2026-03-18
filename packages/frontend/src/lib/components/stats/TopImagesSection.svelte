<script lang="ts">
  /**
   * TopImagesSection Component
   *
   * Wrapper for the top images table with stats and analytics.
   */

  import TopImagesTable from '$lib/components/charts/TopImagesTable.svelte';
  import type { ImageRow } from '$lib/components/images/ImageDetailsList.svelte';
  import { t, m } from '$lib/utils/language';

  const {
    tableData,
    selectedPeriod,
    loading = false,
  }: {
    tableData: ImageRow[];
    selectedPeriod: number;
    loading?: boolean;
  } = $props();
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <TopImagesTable
      title={t(m.stats_topImages)}
      data={tableData}
      {loading}
      days={selectedPeriod}
      showHeader={true}
    />
  </div>
</div>
