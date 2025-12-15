<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import {
    BarChart3,
    HardDrive,
    Image,
    TrendingUp,
    TriangleAlert,
    CheckCircle,
  } from 'lucide-svelte';
  import type { UsageStatsResource, UsageLimitInfo } from '@pixflare/shared/types';
  import { getUserUsageStats, getUsageLimits } from '$lib/api/client';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import StatCard from '$lib/components/analytics/StatCard.svelte';
  import UsageChart from '$lib/components/analytics/UsageChart.svelte';
  import { t, m } from '$lib/utils/language';

  let loading = $state(true);
  let stats = $state<UsageStatsResource | null>(null);
  let limitInfo = $state<UsageLimitInfo | null>(null);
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
      const [statsData, limitsData] = await Promise.all([getUserUsageStats(30), getUsageLimits()]);
      stats = statsData;
      limitInfo = limitsData;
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
</script>

<PageMeta route="settings-usage" />

<div class="space-y-6">
  <!-- Header with link to detailed analytics -->
  <div class="flex justify-between items-center mb-3">
    <p class="text-sm text-base-content/60">{t(m.settings_usage_stats_description)}</p>
    <a href="/app/stats" class="btn btn-sm btn-ghost gap-2">
      <TrendingUp class="w-4 h-4" />
      {t(m.settings_usage_view_analytics)}
    </a>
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

  <!-- Quota Overview (if limits enabled) -->
  {#if limitInfo?.enabled}
    <SettingsCard
      title={t(m.settings_usage_upload_quota)}
      description={t(m.settings_usage_upload_quota_description)}
    >
      <div class="mt-4 space-y-4">
        {#if loading}
          <div class="flex items-center justify-center py-8">
            <span class="loading loading-spinner loading-lg"></span>
          </div>
        {:else if limitInfo}
          <!-- Progress bar -->
          <div>
            <div class="flex justify-between text-sm mb-2">
              <span
                >{t(m.settings_usage_percentage_used, {
                  percentage: limitInfo.percentage.toFixed(1),
                })}</span
              >
              <span class="badge badge-sm capitalize"
                >{t(m.settings_usage_plan_badge, { plan: limitInfo.plan })}</span
              >
            </div>
            <progress
              class="progress {limitInfo.percentage >= 95
                ? 'progress-error'
                : limitInfo.percentage >= 80
                  ? 'progress-warning'
                  : 'progress-primary'} w-full"
              value={limitInfo.current}
              max={limitInfo.limit || 100}
            ></progress>
          </div>

          <!-- Warning if approaching limit -->
          {#if limitInfo.percentage >= 80 && limitInfo.percentage < 100}
            <div class="alert alert-warning">
              <TriangleAlert class="w-5 h-5" />
              <span>
                {t(m.settings_usage_approaching_limit, {
                  remaining:
                    limitInfo.limit && limitInfo.limit - limitInfo.current > 0
                      ? formatNumber(limitInfo.limit - limitInfo.current)
                      : 0,
                })}
              </span>
            </div>
          {:else if limitInfo.percentage >= 100}
            <div class="alert alert-error">
              <TriangleAlert class="w-5 h-5" />
              <span>
                {t(m.settings_usage_limit_reached)}
              </span>
            </div>
          {:else}
            <div class="alert alert-success alert-soft">
              <CheckCircle class="w-5 h-5" />
              <span>
                {t(m.settings_usage_within_limits, {
                  remaining:
                    limitInfo.limit && limitInfo.limit - limitInfo.current > 0
                      ? formatNumber(limitInfo.limit - limitInfo.current)
                      : '∞',
                })}
              </span>
            </div>
          {/if}

          <!-- Upgrade button (disabled for now) -->
          <div class="flex justify-center pt-2">
            <button class="btn btn-primary btn-sm" disabled>
              {t(m.settings_usage_upgrade_plan)}
              <span class="badge badge-sm">{t(m.common_comingSoon)}</span>
            </button>
          </div>
        {/if}
      </div>
    </SettingsCard>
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
        description={limitInfo?.enabled
          ? `${limitInfo.plan} plan`
          : m.settings_usage_unlimitedStorage()}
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
        title={m.settings_usage_bandwidthUsed()}
        value={stats ? formatBytes(stats.bandwidth.total_bytes) : '---'}
        description={m.settings_usage_lastNDays({ days: 30 })}
        color="accent"
        {loading}
      />

      <StatCard
        Icon={BarChart3}
        title={m.settings_usage_requests()}
        value={stats ? formatNumber(stats.requests.total_count) : '---'}
        description={m.settings_usage_lastNDays({ days: 30 })}
        color="info"
        {loading}
      />
    </div>

    {#if stats?.bandwidth.by_day && stats.requests.by_day}
      <div class="grid gap-4 md:grid-cols-2 mt-6">
        <div>
          <h4 class="font-semibold mb-3">{m.settings_usage_bandwidthTitle()}</h4>
          <UsageChart
            data={stats.bandwidth.by_day.map((d) => ({
              date: d.date,
              value: d.bytes,
            }))}
            metric="bandwidth"
            {loading}
          />
        </div>

        <div>
          <h4 class="font-semibold mb-3">{m.settings_usage_requests()}</h4>
          <UsageChart
            data={stats.requests.by_day.map((d) => ({
              date: d.date,
              value: d.count,
            }))}
            metric="requests"
            {loading}
          />
        </div>
      </div>
    {/if}
  </SettingsCard>
</div>
