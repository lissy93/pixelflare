<script lang="ts">
  import { onMount } from 'svelte';
  import { Activity, HardDrive, Image, Database } from 'lucide-svelte';
  import { ANALYTICS_DEFAULT_DAYS } from '@pixflare/config';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { getUserUsageStats } from '$lib/api/client';
  import { formatBytes } from '$lib/utils/format';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import { isSectionCollapsed } from '$lib/utils/homepage-sections';
  import CollapsibleSection from '$lib/components/dashboard/CollapsibleSection.svelte';
  import MiniStatCard from './MiniStatCard.svelte';
  import MiniBandwidthChart from './MiniBandwidthChart.svelte';
  import MiniCountryChart from './MiniCountryChart.svelte';

  let loading = $state(true);
  let stats = $state<UsageStatsResource | null>(null);

  onMount(() => {
    // Delay loading to not impact initial page load
    const timer = setTimeout(async () => {
      try {
        stats = await getUserUsageStats(ANALYTICS_DEFAULT_DAYS, 0, ['country']);
      } catch (err) {
        handleWarn(err, { operation: 'load mini stats', component: 'MiniStatsOverview' });
        stats = null;
      } finally {
        loading = false;
      }
    }, 500);

    return () => clearTimeout(timer);
  });

  const title = $derived.by(() => t(m.stats_mini_title));
  const viewFull = $derived.by(() => t(m.stats_mini_viewFull));
  const requests = $derived.by(() => t(m.stats_mini_requests));
  const bandwidth = $derived.by(() => t(m.stats_mini_bandwidth));
  const images = $derived.by(() => t(m.stats_mini_images));
  const storage = $derived.by(() => t(m.stats_mini_storage));
</script>

{#if stats?.enabled || loading}
  <CollapsibleSection
    id="mini-stats"
    {title}
    viewAllHref="/app/stats"
    viewAllText={viewFull}
    defaultCollapsed={isSectionCollapsed('mini-stats')}
  >
    <div class="card bg-base-100 shadow-sm mb-6">
      <div class="card-body p-4 sm:p-6">
        <!-- Mini Stat Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-4">
          <MiniStatCard
            icon={Activity}
            label={requests}
            value={formatCompactNumber(stats?.requests.total_count || 0)}
            {loading}
          />
          <MiniStatCard
            icon={HardDrive}
            label={bandwidth}
            value={formatBytes(stats?.bandwidth.total_bytes || 0)}
            {loading}
          />
          <MiniStatCard
            icon={Image}
            label={images}
            value={(stats?.storage.total_images || 0).toString()}
            {loading}
          />
          <MiniStatCard
            icon={Database}
            label={storage}
            value={formatBytes(stats?.storage.total_bytes || 0)}
            {loading}
          />
        </div>

        <!-- Charts Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
          <MiniBandwidthChart data={stats?.bandwidth.by_day || []} {loading} />
          <MiniCountryChart data={stats?.requests.by_country || {}} {loading} />
        </div>
      </div>
    </div>
  </CollapsibleSection>
{/if}
