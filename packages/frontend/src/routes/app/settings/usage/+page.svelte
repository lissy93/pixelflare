<script lang="ts">
  import { onMount } from 'svelte';
  import { BarChart3, HardDrive, Image, TrendingUp } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { getUserUsageStats } from '$lib/api/client';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import StatCard from '$lib/components/analytics/StatCard.svelte';
  import UsageChart from '$lib/components/analytics/UsageChart.svelte';
  import * as m from '@pixflare/i18n/messages';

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
      error = err instanceof Error ? err.message : m.settings_usage_errorLoading();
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
  <title>{m.settings_usage_title()} - {m.settings_title()} - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader
    title={m.settings_usage_title()}
    description={m.settings_usage_description()}
  />

  <!-- Period selector -->
  <div class="flex justify-end gap-2">
    <button
      class="btn btn-sm {selectedPeriod === 7 ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => (selectedPeriod = 7)}
    >
      {m.settings_usage_periodLast7()}
    </button>
    <button
      class="btn btn-sm {selectedPeriod === 30 ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => (selectedPeriod = 30)}
    >
      {m.settings_usage_periodLast30()}
    </button>
    <button
      class="btn btn-sm {selectedPeriod === 90 ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => (selectedPeriod = 90)}
    >
      {m.settings_usage_periodLast90()}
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
      <span>{m.settings_usage_analyticsDisabled()}</span>
    </div>
  {/if}

  <!-- Storage Usage -->
  <SettingsCard
    title={m.settings_usage_storageTitle()}
    description={m.settings_usage_storageDescription()}
  >
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <StatCard
        Icon={Image}
        title={m.settings_usage_totalImages()}
        value={stats ? formatNumber(stats.storage.total_images) : '---'}
        description={m.settings_usage_acrossAllAlbums()}
        color="primary"
        {loading}
      />

      <StatCard
        Icon={HardDrive}
        title={m.settings_usage_storageUsed()}
        value={stats ? formatBytes(stats.storage.total_bytes) : '---'}
        description={m.settings_usage_unlimitedStorage()}
        color="secondary"
        {loading}
      />
    </div>
  </SettingsCard>

  <!-- Bandwidth Usage -->
  <SettingsCard
    title={m.settings_usage_bandwidthTitle()}
    description={m.settings_usage_bandwidthDescription()}
  >
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <StatCard
        Icon={TrendingUp}
        title={m.settings_usage_lastNDays({ days: selectedPeriod })}
        value={stats ? formatBytes(stats.bandwidth.total_bytes) : '---'}
        description={m.settings_usage_bandwidthUsed()}
        color="accent"
        {loading}
      />

      <StatCard
        Icon={BarChart3}
        title={m.settings_usage_requests()}
        value={stats ? formatNumber(stats.requests.total_count) : '---'}
        description={m.settings_usage_lastNDays({ days: selectedPeriod })}
        color="info"
        {loading}
      />
    </div>
  </SettingsCard>

  <!-- Bandwidth History -->
  {#if stats?.enabled}
    <SettingsCard
      title={m.settings_usage_bandwidthHistoryTitle()}
      description={m.settings_usage_bandwidthHistoryDescription()}
    >
      <UsageChart
        data={stats.bandwidth.by_day?.map((d) => ({ date: d.date, value: d.bytes })) || []}
        metric="bandwidth"
        {loading}
      />
    </SettingsCard>

    <!-- Request History -->
    <SettingsCard
      title={m.settings_usage_requestHistoryTitle()}
      description={m.settings_usage_requestHistoryDescription()}
    >
      <UsageChart
        data={stats.requests.by_day?.map((d) => ({ date: d.date, value: d.count })) || []}
        metric="requests"
        {loading}
      />
    </SettingsCard>
  {/if}
</div>
