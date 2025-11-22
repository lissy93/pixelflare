<script lang="ts">
  import { onMount } from 'svelte';
  import { BarChart3, TrendingUp, Globe2 } from 'lucide-svelte';
  import type { ImageResource, ImageStatsResource } from '@pixflare/shared/types';
  import { getImageStats } from '$lib/api/client';

  const { image }: { image: ImageResource } = $props();

  let loading = $state(true);
  let stats = $state<ImageStatsResource | null>(null);
  let selectedPeriod = $state(30);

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

  // Get top countries by request count
  const topCountries = $derived.by(() => {
    if (!stats?.requests.by_country) return [];
    return Object.entries(stats.requests.by_country)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  });

  // Get top variants by bandwidth
  const topVariants = $derived.by(() => {
    if (!stats?.bandwidth.by_variant) return [];
    return Object.entries(stats.bandwidth.by_variant)
      .map(([variant, bytes]) => ({ variant, bytes }))
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3);
  });

  async function loadStats() {
    loading = true;
    try {
      stats = await getImageStats(image.id, selectedPeriod);
    } catch (err) {
      console.error('Failed to load image stats:', err);
      stats = null;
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

<div class="card bg-base-200 shadow-sm">
  <div class="card-body p-4">
    <div class="flex items-center justify-between mb-4">
      <h3 class="card-title text-lg">Usage Stats</h3>
      <div class="join join-horizontal">
        <button
          class="btn btn-xs join-item {selectedPeriod === 7 ? 'btn-primary' : 'btn-ghost'}"
          onclick={() => (selectedPeriod = 7)}
        >
          7d
        </button>
        <button
          class="btn btn-xs join-item {selectedPeriod === 30 ? 'btn-primary' : 'btn-ghost'}"
          onclick={() => (selectedPeriod = 30)}
        >
          30d
        </button>
      </div>
    </div>

    {#if loading}
      <div class="flex items-center justify-center h-32">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if !stats?.enabled}
      <div class="text-center text-sm text-base-content/60 py-4">
        <BarChart3 class="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>Analytics not enabled</p>
      </div>
    {:else}
      <div class="space-y-4">
        <!-- Bandwidth and Requests -->
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-base-300 rounded-lg p-3">
            <div class="flex items-center gap-2 text-xs text-base-content/60 mb-1">
              <TrendingUp class="w-3 h-3" />
              <span>Bandwidth</span>
            </div>
            <div class="text-lg font-bold">{formatBytes(stats.bandwidth.total_bytes)}</div>
          </div>
          <div class="bg-base-300 rounded-lg p-3">
            <div class="flex items-center gap-2 text-xs text-base-content/60 mb-1">
              <BarChart3 class="w-3 h-3" />
              <span>Requests</span>
            </div>
            <div class="text-lg font-bold">{formatNumber(stats.requests.total_count)}</div>
          </div>
        </div>

        <!-- Top Variants -->
        {#if topVariants.length > 0}
          <div>
            <div class="text-xs text-base-content/60 mb-2">Top Variants by Bandwidth</div>
            <div class="space-y-2">
              {#each topVariants as { variant, bytes }}
                <div class="flex justify-between items-center text-sm">
                  <span class="font-mono text-xs bg-base-300 px-2 py-1 rounded">{variant}</span>
                  <span class="text-base-content/70">{formatBytes(bytes)}</span>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Top Countries -->
        {#if topCountries.length > 0}
          <div>
            <div class="text-xs text-base-content/60 mb-2 flex items-center gap-1">
              <Globe2 class="w-3 h-3" />
              <span>Top Countries by Requests</span>
            </div>
            <div class="space-y-2">
              {#each topCountries as { country, count }}
                <div class="flex justify-between items-center text-sm">
                  <span class="font-medium">{country === 'XX' ? 'Unknown' : country}</span>
                  <span class="text-base-content/70">{formatNumber(count)}</span>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
