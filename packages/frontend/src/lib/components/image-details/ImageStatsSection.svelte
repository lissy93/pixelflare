<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ChartColumn, Globe, TrendingUp } from 'lucide-svelte';
  import type { ImageResource, ImageStatsResource } from '@pixflare/shared/types';
  import { getImageStats } from '$lib/api/client';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import BarChart from '$lib/components/charts/BarChart.svelte';
  import DonutChart from '$lib/components/charts/DonutChart.svelte';
  import SparkBar from '$lib/components/charts/SparkBar.svelte';

  const { image }: { image: ImageResource } = $props();

  let loading = $state(true);
  let stats = $state<ImageStatsResource | null>(null);
  let selectedPeriod = $state(30);

  // Transform data for charts
  const countryChartData = $derived.by(() => {
    if (!stats?.requests.by_country) return [];
    return Object.entries(stats.requests.by_country)
      .map(([code, count]) => ({
        flag: getCountryFlag(code),
        name: getCountryName(code),
        code: code.toLocaleLowerCase(),
        value: count
      }))
      .sort((a, b) => b.value - a.value);
  });

  const variantChartData = $derived.by(() => {
    if (!stats?.requests.by_variant) return [];
    return Object.entries(stats.requests.by_variant)
      .map(([variant, count]) => ({
        name: variant,
        value: count
      }));
  });

  const requestsOverTime = $derived.by(() => {
    if (!stats?.requests.by_day) return [];
    return stats.requests.by_day.map(item => ({
      date: item.date,
      value: item.count
    }));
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

  // Load stats on mount and when period changes
  $effect(() => {
    // Track selectedPeriod as dependency
    const period = selectedPeriod;
    // Run loadStats untracked to prevent infinite loops
    untrack(() => {
      loadStats();
    });
  });
</script>

<div class="card bg-base-200 shadow-sm row-span-3">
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
        <ChartColumn class="w-8 h-8 mx-auto mb-2 opacity-50" />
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
              <ChartColumn class="w-3 h-3" />
              <span>Requests</span>
            </div>
            <div class="text-lg font-bold">{formatNumber(stats.requests.total_count)}</div>
          </div>
        </div>

        <!-- Requests Over Time Sparkline -->
        {#if requestsOverTime.length > 0}
          <div>
            <div class="text-base-content/60 my-2">Requests Over Time</div>
            <SparkBar data={requestsOverTime} unit="requests" />
          </div>
        {/if}

        <!-- Top Countries -->
        {#if countryChartData.length > 0}
          <div>
            <div class="text-base-content/60 my-2">Top Countries by Requests</div>
            <div class="space-y-2">
              {#each countryChartData.slice(0, 10) as country}
                {@const percentage = (country.value / countryChartData[0].value) * 100}
                <div class="flex items-center gap-2">
                  <div class="w-24 truncate" title={country.name}>
                    <img src="{`https://flagcdn.com/w40/${country.code}.png`}" alt="{country.flag}" class="inline outline-none border-none h-3 w-5 mr-1 rounded-xs object-cover" />
                    {country.name}
                  </div>
                  <div class="flex-1 bg-base-300 rounded-full h-2 overflow-hidden">
                    <div
                      class="bg-primary/60 h-full rounded-full transition-all duration-300"
                      style="width: {percentage}%"
                    ></div>
                  </div>
                  <div class="text-md text-base-content/70 w-16 text-right">
                    {formatNumber(country.value)}
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Variant Distribution -->
        {#if variantChartData.length > 0}
          <div class="">
            <div class="text-base-content/60 my-2">Requests per Variant</div>
            <DonutChart className="w-[100px]" data={variantChartData} height="100px" formatter={formatNumber} />
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
