<script lang="ts">
  import { onMount } from 'svelte';
  import { BarChart3, HardDrive, Zap, Image, TrendingUp } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { getUserUsageStats } from '$lib/api/client';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import StatCard from '$lib/components/analytics/StatCard.svelte';
  import UsageChart from '$lib/components/analytics/UsageChart.svelte';

  let loading = $state(true);
  let stats = $state<UsageStatsResource | null>(null);
  let selectedPeriod = $state(30);
  let error = $state<string | null>(null);

  // Format bytes to human-readable
  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  }

  // Format number with commas
  function formatNumber(num: number): string {
    return num.toLocaleString();
  }

  async function loadStats() {
    loading = true;
    error = null;
    try {
      stats = await getUserUsageStats(selectedPeriod);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load usage stats';
      console.error('Failed to load usage stats:', err);
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadStats();
  });

  // Reload when period changes
  $effect(() => {
    if (selectedPeriod) {
      loadStats();
    }
  });
</script>

<svelte:head>
  <title>Usage - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader title="Usage" description="Monitor your storage and bandwidth usage" />

  <!-- Period selector -->
  <div class="flex justify-end gap-2">
    <button
      class="btn btn-sm {selectedPeriod === 7 ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => (selectedPeriod = 7)}
    >
      Last 7 days
    </button>
    <button
      class="btn btn-sm {selectedPeriod === 30 ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => (selectedPeriod = 30)}
    >
      Last 30 days
    </button>
    <button
      class="btn btn-sm {selectedPeriod === 90 ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => (selectedPeriod = 90)}
    >
      Last 90 days
    </button>
  </div>

  {#if error}
    <div class="alert alert-error">
      <span>{error}</span>
    </div>
  {/if}

  {#if !stats?.enabled && !loading}
    <div class="alert alert-info">
      <BarChart3 class="w-5 h-5" />
      <span>Analytics is not enabled. Contact your administrator to enable usage tracking.</span>
    </div>
  {/if}

  <!-- Storage Usage -->
  <SettingsCard
    title="Storage Usage"
    description="Track how much storage space your images are using"
  >
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <StatCard
        icon={Image}
        title="Total Images"
        value={stats ? formatNumber(stats.storage.total_images) : '---'}
        description="Across all albums"
        color="primary"
        {loading}
      />

      <StatCard
        icon={HardDrive}
        title="Storage Used"
        value={stats ? formatBytes(stats.storage.total_bytes) : '---'}
        description="Of unlimited storage"
        color="secondary"
        {loading}
      />
    </div>
  </SettingsCard>

  <!-- Bandwidth Usage -->
  <SettingsCard title="Bandwidth Usage" description="Monitor your data transfer and requests">
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <StatCard
        icon={TrendingUp}
        title="Last {selectedPeriod} days"
        value={stats ? formatBytes(stats.bandwidth.total_bytes) : '---'}
        description="Bandwidth used"
        color="accent"
        {loading}
      />

      <StatCard
        icon={BarChart3}
        title="Requests"
        value={stats ? formatNumber(stats.requests.total_count) : '---'}
        description="Last {selectedPeriod} days"
        color="info"
        {loading}
      />
    </div>
  </SettingsCard>

  <!-- Bandwidth History -->
  {#if stats?.enabled}
    <SettingsCard title="Bandwidth History" description="Daily bandwidth usage over time">
      <UsageChart
        data={stats.bandwidth.by_day?.map((d) => ({ date: d.date, value: d.bytes })) || []}
        metric="bandwidth"
        {loading}
      />
    </SettingsCard>

    <!-- Request History -->
    <SettingsCard title="Request History" description="Daily request count over time">
      <UsageChart
        data={stats.requests.by_day?.map((d) => ({ date: d.date, value: d.count })) || []}
        metric="requests"
        {loading}
      />
    </SettingsCard>
  {/if}
</div>
