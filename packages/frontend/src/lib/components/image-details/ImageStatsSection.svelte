<script lang="ts">
  import { untrack } from 'svelte';
  import { ChartColumn, TrendingUp } from '@lucide/svelte';
  import type { ImageResource, ImageStatsResource } from '@pixflare/shared/types';
  import { getImageStats } from '$lib/api/client';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import { groupReferrersByDomain } from '$lib/utils/referrer-helpers';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import SparkBar from '$lib/components/charts/SparkBar.svelte';
  import VariantUsageChart from '$lib/components/charts/VariantUsageChart.svelte';
  import CollapsibleSection from '$lib/components/stats/CollapsibleSection.svelte';
  import CountryList from '$lib/components/stats/CountryList.svelte';
  import ReferrerDomainList from '$lib/components/stats/ReferrerDomainList.svelte';
  import FormatUsageChart from '$lib/components/image-details/stats/FormatUsageChart.svelte';

  const { image }: { image: ImageResource } = $props();

  let loading = $state(true);
  let stats = $state<ImageStatsResource | null>(null);
  let selectedPeriod = $state(30);
  let requestsOverTimeExpanded = $state(true);
  let topCountriesExpanded = $state(true);
  let topReferrersExpanded = $state(true);
  let variantUsageExpanded = $state(false);
  let formatUsageExpanded = $state(false);

  const periods = [7, 30, 90];

  const countryChartData = $derived.by(() => {
    if (!stats?.requests.by_country) return [];
    return Object.entries(stats.requests.by_country)
      .map(([code, count]) => ({
        flag: getCountryFlag(code),
        name: getCountryName(code),
        code: code.toLocaleLowerCase(),
        value: count,
      }))
      .sort((a, b) => b.value - a.value);
  });

  const groupedReferrers = $derived.by(() => {
    if (!stats?.requests.by_referrer) return [];
    return groupReferrersByDomain(stats.requests.by_referrer);
  });

  const numberOfVariants = $derived.by(() => {
    if (!stats?.requests.by_variant) return 0;
    return Object.keys(stats.requests.by_variant).length;
  });

  const hasFormatData = $derived.by(() => {
    if (!stats?.requests.by_format) return false;
    return Object.keys(stats.requests.by_format).length > 1;
  });

  const requestsOverTime = $derived.by(() => {
    if (!stats?.requests.by_day) return [];
    return stats.requests.by_day.map((item) => ({
      date: item.date,
      value: item.count,
    }));
  });

  async function loadStats() {
    loading = true;
    try {
      stats = await getImageStats(image.id, selectedPeriod);
    } catch (err) {
      handleWarn(err, { operation: 'load image stats', component: 'ImageStatsSection' });
      stats = null;
    } finally {
      loading = false;
    }
  }

  // Load stats on mount and when period changes
  $effect(() => {
    void selectedPeriod;
    untrack(() => loadStats());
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
  const topReferrersLabel = 'Top Referrers';
  const variantUsageLabel = $derived.by(() => t(m.stats_image_variantUsage));
  const formatUsageLabel = 'Format Usage';
</script>

<div class="card w-full bg-base-200 shadow-sm row-span-2">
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
          <CollapsibleSection
            title={requestsOverTimeLabel}
            bind:expanded={requestsOverTimeExpanded}
          >
            <SparkBar data={requestsOverTime} unit="requests" days={selectedPeriod} />
          </CollapsibleSection>
        {/if}

        <!-- Top Countries -->
        {#if countryChartData.length > 0}
          <CollapsibleSection title={topCountriesLabel} bind:expanded={topCountriesExpanded}>
            <CountryList countries={countryChartData.slice(0, 10)} />
          </CollapsibleSection>
        {/if}

        <!-- Top Referrers -->
        {#if groupedReferrers.length > 0}
          <CollapsibleSection title={topReferrersLabel} bind:expanded={topReferrersExpanded}>
            <ReferrerDomainList domains={groupedReferrers.slice(0, 10)} />
          </CollapsibleSection>
        {/if}

        <!-- Variant Usage -->
        {#if numberOfVariants > 1}
          <CollapsibleSection title={variantUsageLabel} bind:expanded={variantUsageExpanded}>
            <VariantUsageChart
              requestsByVariant={stats.requests.by_variant}
              bandwidthByVariant={stats.bandwidth.by_variant}
            />
          </CollapsibleSection>
        {/if}

        <!-- Format Usage -->
        {#if hasFormatData}
          <CollapsibleSection title={formatUsageLabel} bind:expanded={formatUsageExpanded}>
            <FormatUsageChart {stats} />
          </CollapsibleSection>
        {/if}
      </div>
    {/if}
  </div>
</div>
