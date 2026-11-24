<script lang="ts">
  import { untrack } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import {
    BarChart3,
    AlertCircle,
    Clock,
    Image,
    Folder,
    GitBranch,
    ChevronDown,
    ChevronRight,
  } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { ImageFlowData } from '$lib/api/client';
  import {
    loadUsageStats,
    loadImageFlows,
    transformImageFlowToTableData,
  } from '$lib/utils/stats-loader';
  import { t, m } from '$lib/utils/language';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Skeleton from '$lib/components/ui/Skeleton.svelte';
  import MetricsOverview from '$lib/components/stats/MetricsOverview.svelte';
  import TrafficChart from '$lib/components/stats/TrafficChart.svelte';
  import GeographicDistribution from '$lib/components/stats/GeographicDistribution.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import TopReferrersSection from '$lib/components/stats/TopReferrersSection.svelte';
  import BandwidthEfficiencyCard from '$lib/components/stats/BandwidthEfficiencyCard.svelte';
  import TopImagesTable from '$lib/components/charts/TopImagesTable.svelte';
  import TopAlbumsTable from '$lib/components/stats/TopAlbumsTable.svelte';
  import RequestsFlowDiagram from '$lib/components/stats/RequestsFlowDiagram.svelte';

  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);
  let previousStats = $state<UsageStatsResource | null>(null);
  let selectedPeriod = $state(30);

  // Expandable sections state
  let expandedSections = $state<Set<string>>(new Set());
  let flowsData = $state<ImageFlowData[] | null>(null);
  let flowsLoading = $state(false);
  let flowsLoaded = $state(false);
  let topImagesCount = $state(25);

  const hasEnoughData = $derived(stats?.requests?.by_day && stats.requests.by_day.length >= 5);

  const daysUntilEnoughData = $derived(Math.max(0, 7 - (stats?.requests?.by_day?.length ?? 0)));

  async function loadData() {
    loading = true;
    loadError = false;
    try {
      const { currentStats, prevStats, error } = await loadUsageStats(selectedPeriod);
      if (error) {
        loadError = true;
        stats = null;
        previousStats = null;
      } else {
        stats = currentStats;
        previousStats = prevStats;
      }
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      loadData();
      // Reset flows data when period changes
      flowsData = null;
      flowsLoaded = false;
    });
  });

  // Derived data for components
  const statsWithFlows = $derived.by(() => {
    if (!stats || !flowsData) return stats;
    return {
      ...stats,
      image_flow: flowsData,
    };
  });

  const imageTableData = $derived(transformImageFlowToTableData(flowsData));

  // Load flows data lazily
  async function loadFlowsData() {
    if (flowsLoaded || flowsLoading) return;

    flowsLoading = true;
    try {
      const { flows } = await loadImageFlows(selectedPeriod);
      flowsData = flows;
      flowsLoaded = true;
    } finally {
      flowsLoading = false;
    }
  }

  // Toggle section expansion
  function toggleSection(section: string) {
    const newSet = new Set(expandedSections);
    if (newSet.has(section)) {
      newSet.delete(section);
    } else {
      newSet.add(section);
      // Lazy load flows data when any section is expanded for the first time
      if (!flowsLoaded) {
        loadFlowsData();
      }
    }
    expandedSections = newSet;
  }

  // Expandable sections configuration
  const sections = [
    {
      id: 'top-images',
      title: 'Top Images',
      icon: Image,
      hasData: () => imageTableData && imageTableData.length > 0,
    },
    {
      id: 'top-albums',
      title: 'Top Albums',
      icon: Folder,
      hasData: () => !!statsWithFlows,
    },
    {
      id: 'request-flows',
      title: 'Request Flows',
      icon: GitBranch,
      hasData: () => !!statsWithFlows,
    },
  ] as const;

  // Translations
  const title = $derived.by(() => t(m.stats_title));
  const subtitle = $derived.by(() => t(m.stats_subtitle));
  const notEnabledTitle = $derived.by(() => t(m.stats_notEnabled_title));
  const notEnabledDescription = $derived.by(() => t(m.stats_notEnabled_description));
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between flex-col sm:flex-row">
      <div>
        <h1 class="text-3xl font-bold">{title}</h1>
        <p class="text-base-content/60 mt-1">{subtitle}</p>
      </div>
      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <!-- Skeleton Loading State -->
    <div class="space-y-6">
      <!-- Metrics Overview Skeleton -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {#each Array(4) as _}
          <Skeleton variant="card" />
        {/each}
      </div>

      <!-- Charts Skeleton -->
      <div class="grid grid-cols-1 2xl:grid-cols-2 gap-6">
        <Skeleton variant="card" />
        <Skeleton variant="card" />
      </div>

      <!-- Additional Cards Skeleton -->
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Skeleton variant="card" />
        <Skeleton variant="card" />
      </div>
    </div>
  {:else if loadError}
    <EmptyState
      icon={AlertCircle}
      title={t(m.stats_failedToLoad)}
      description="There was an error loading your analytics data. Please try again."
      actionText="Retry"
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else if !stats?.enabled}
    <EmptyState
      icon={BarChart3}
      title={notEnabledTitle}
      description={notEnabledDescription}
      showCard={true}
    />
  {:else if !hasEnoughData}
    <EmptyState
      icon={Clock}
      title={t(m.stats_waitingForData)}
      description="Your analytics are set up and collecting data. But we need at least a week of data to show you your trends. Check back in {daysUntilEnoughData} days."
      variant="info"
      showCard={true}
    />
  {:else}
    <!-- Key Metrics Overview -->
    <MetricsOverview {stats} {previousStats} {loading} />

    <!-- Traffic and Geographic Distribution -->
    <div class="grid grid-cols-1 2xl:grid-cols-2 gap-6 mb-6">
      <TrafficChart {stats} {loading} days={selectedPeriod} showViewAll={true} />
      <GeographicDistribution {stats} days={selectedPeriod} {loading} />
    </div>

    <!-- Top Referrers and Bandwidth Efficiency -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
      <TopReferrersSection
        {stats}
        days={selectedPeriod}
        {loading}
        limit={10}
        showViewAll={true}
        compact={true}
      />
      <BandwidthEfficiencyCard {stats} {loading} />
    </div>

    <!-- Expandable Sections: Top Images, Top Albums, Request Flows -->
    <div class="space-y-4 mb-6">
      {#each sections as section}
        {@const Icon = section.icon}
        {@const isExpanded = expandedSections.has(section.id)}

        <div class="card bg-base-200 shadow-sm">
          <div class="card-body">
            <button
              onclick={() => toggleSection(section.id)}
              aria-expanded={isExpanded}
              aria-controls="{section.id}-content"
              class="flex items-center justify-between w-full text-left hover:opacity-80 transition-opacity cursor-pointer focus:ring-2 focus:ring-primary focus:outline-none rounded"
            >
              <h2 id="{section.id}-heading" class="card-title flex items-center gap-2">
                <Icon class="w-5 h-5" />
                {section.title}
              </h2>
              {#if isExpanded}
                <ChevronDown class="w-5 h-5" />
              {:else}
                <ChevronRight class="w-5 h-5" />
              {/if}
            </button>

            {#if isExpanded}
              <div
                id="{section.id}-content"
                role="region"
                aria-labelledby="{section.id}-heading"
                class="mt-4"
              >
                {#if flowsLoading}
                  <Skeleton variant="table" />
                {:else if section.hasData()}
                  {#if section.id === 'top-images'}
                    <TopImagesTable data={imageTableData} />
                  {:else if section.id === 'top-albums'}
                    <TopAlbumsTable stats={statsWithFlows} embedded={true} />
                  {:else if section.id === 'request-flows'}
                    <RequestsFlowDiagram stats={statsWithFlows} bind:topImagesCount />
                  {/if}
                {:else}
                  <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
                    <Icon class="w-12 h-12 mb-2 opacity-30" />
                    <p class="text-sm">No {section.title.toLowerCase()} data available</p>
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
