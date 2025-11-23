<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { slide } from 'svelte/transition';
  import { ChartColumn, ChevronDown, ChevronUp, Globe, Lightbulb, TrendingUp } from 'lucide-svelte';
  import type { ImageResource, ImageStatsResource } from '@pixflare/shared/types';
  import { getImageStats } from '$lib/api/client';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';
  import BarChart from '$lib/components/charts/BarChart.svelte';
  import DonutChart from '$lib/components/charts/DonutChart.svelte';
  import SparkBar from '$lib/components/charts/SparkBar.svelte';
  import MiniBarChart from '$lib/components/charts/MiniBarChart.svelte';

  const { image }: { image: ImageResource } = $props();

  let loading = $state(true);
  let stats = $state<ImageStatsResource | null>(null);
  let selectedPeriod = $state(30);
  let expanded = $state({
    requestsOverTime: true,
    topCountries: true,
    variantUsage: false,
  });

  const periods = [7, 30, 90];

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

  const bandwidthChartData = $derived.by(() => {
    if (!stats?.bandwidth.by_variant) return [];
    return Object.entries(stats.bandwidth.by_variant)
      .map(([variant, bytes]) => ({
        name: variant,
        value: bytes
      }))
      .sort((a, b) => b.value - a.value);
  });

  const numberOfVariants = $derived.by(() => {
    if (!stats?.requests.by_variant) return 0;
    return Object.keys(stats.requests.by_variant).length;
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

  // Translations
  const title = $derived.by(() => t(m.stats_image_title));
  const notConfiguredTitle = $derived.by(() => t(m.stats_image_notConfigured_title));
  const notConfiguredDesc = $derived.by(() => t(m.stats_image_notConfigured_description));
  const noDataTitle = $derived.by(() => t(m.stats_image_noData_title));
  const noDataDesc = $derived.by(() => t(m.stats_image_noData_description));
  const bandwidthLabel = $derived.by(() => t(m.stats_image_bandwidth));
  const requestsLabel = $derived.by(() => t(m.stats_image_requests));
  const requestsOverTimeLabel = $derived.by(() => t(m.stats_image_requestsOverTime));
  const topCountriesLabel = $derived.by(() => t(m.stats_image_topCountries));
  const variantUsageLabel = $derived.by(() => t(m.stats_image_variantUsage));
  const tipTitle = $derived.by(() => t(m.stats_image_tip));
  const tipDesc = $derived.by(() => t(m.stats_image_variantTip));
</script>

{#snippet collapsibleSection(key: keyof typeof expanded, title: string, children: any)}
  <button
    class="w-full flex items-center justify-between text-base-content/60 mt-4 mb-2 hover:text-base-content transition-colors"
    onclick={() => (expanded[key] = !expanded[key])}
  >
    <span class="cursor-pointer">{title}</span>
    {#if expanded[key]}
      <ChevronUp class="w-4 h-4" />
    {:else}
      <ChevronDown class="w-4 h-4" />
    {/if}
  </button>
  {#if expanded[key]}
    <div transition:slide={{ duration: 300 }}>
      {@render children()}
    </div>
  {/if}
{/snippet}

<div class="card w-full bg-base-200 shadow-sm row-span-3">
  <div class="card-body p-4">
    <div class="flex items-center justify-between mb-4">
      <h3 class="card-title text-lg">{title}</h3>
      <div class="join join-horizontal">
        {#each periods as period}
          <button
            class="btn btn-xs join-item {selectedPeriod === period ? 'btn-primary' : 'btn-soft'}"
            onclick={() => (selectedPeriod = period)}
          >
            {period}d
          </button>
        {/each}
      </div>
    </div>

    {#if loading}
      <div class="flex items-center justify-center h-32">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if !stats?.enabled}
      <div class="text-center py-8">
        <ChartColumn class="w-12 h-12 mx-auto mb-3 text-base-content/30" />
        <h4 class="text-base font-medium text-base-content/80 mb-2">{notConfiguredTitle}</h4>
        <p class="text-sm text-base-content/60 max-w-xs mx-auto">
          {notConfiguredDesc}
        </p>
      </div>
    {:else if stats.requests.total_count === 0 || stats.bandwidth.total_bytes === 0}
      <div class="text-center py-8">
        <ChartColumn class="w-12 h-12 mx-auto mb-3 text-base-content/30" />
        <h4 class="text-base font-medium text-base-content/80 mb-2">{noDataTitle}</h4>
        <p class="text-sm text-base-content/60 max-w-xs mx-auto">
          {noDataDesc}
        </p>
      </div>
    {:else}
      <div class="space-y-4">
        <!-- Bandwidth and Requests -->
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-base-300 rounded-lg p-3">
            <div class="flex items-center gap-2 text-xs text-base-content/60 mb-1">
              <TrendingUp class="w-3 h-3" />
              <span>{bandwidthLabel}</span>
            </div>
            <div class="text-lg font-bold">{formatBytes(stats.bandwidth.total_bytes)}</div>
          </div>
          <div class="bg-base-300 rounded-lg p-3">
            <div class="flex items-center gap-2 text-xs text-base-content/60 mb-1">
              <ChartColumn class="w-3 h-3" />
              <span>{requestsLabel}</span>
            </div>
            <div class="text-lg font-bold">{formatNumber(stats.requests.total_count)}</div>
          </div>
        </div>

        <!-- Requests Over Time Sparkline -->
        {#if requestsOverTime.length > 0}
          {@render collapsibleSection('requestsOverTime', requestsOverTimeLabel, requestsOverTimeContent)}
        {/if}

        {#snippet requestsOverTimeContent()}
          <SparkBar data={requestsOverTime} unit="requests" />
        {/snippet}

        <!-- Top Countries -->
        {#if countryChartData.length > 0}
          {@render collapsibleSection('topCountries', topCountriesLabel, topCountriesContent)}
        {/if}

        {#snippet topCountriesContent()}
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
                    class="bg-primary/80 h-full rounded-full transition-all duration-300 hover:bg-primary"
                    style="width: {percentage}%"
                  ></div>
                </div>
                <div class="text-md text-base-content/70 w-16 text-right">
                  {formatNumber(country.value)}
                </div>
              </div>
            {/each}
          </div>
        {/snippet}

        <!-- Variant Usage Expandable -->
        {#if numberOfVariants > 1}
          {@render collapsibleSection('variantUsage', variantUsageLabel, variantUsageContent)}
        {/if}

        {#snippet variantUsageContent()}
          <div class="grid grid-cols-3 mb-3">
            {#if variantChartData.length > 0}
              <DonutChart data={variantChartData} height="128px" formatter={formatNumber} />
            {/if}
            {#if bandwidthChartData.length > 0}
              <div class="col-span-2">
                <MiniBarChart data={bandwidthChartData} height="128px" formatter={formatBytes} />
              </div>
            {/if}
          </div>
          <div role="alert" class="alert alert-info alert-soft">
            <Lightbulb />
            <span>
              <strong>{tipTitle}</strong> {tipDesc}
            </span>
          </div>
        {/snippet}
        
      </div>
    {/if}
  </div>
</div>
