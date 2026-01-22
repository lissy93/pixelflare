<script lang="ts">
  import { untrack } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import {
    BarChart3,
    AlertCircle,
    Clock,
    Image,
    Folder,
    Globe,
    PieChart,
    GitBranch,
    ArrowRight,
    MapPin,
  } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { loadUsageStats } from '$lib/utils/stats-loader';
  import { t, m } from '$lib/utils/language';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import MetricsOverview from '$lib/components/stats/MetricsOverview.svelte';
  import TrafficChart from '$lib/components/stats/TrafficChart.svelte';
  import GeographicDistribution from '$lib/components/stats/GeographicDistribution.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import TopReferrersSection from '$lib/components/stats/TopReferrersSection.svelte';
  import BandwidthEfficiencyCard from '$lib/components/stats/BandwidthEfficiencyCard.svelte';

  let loading = $state(true);
  let loadError = $state(false);
  let stats = $state<UsageStatsResource | null>(null);
  let previousStats = $state<UsageStatsResource | null>(null);
  let selectedPeriod = $state(30);

  const hasEnoughData = $derived(stats?.requests?.by_day && stats.requests.by_day.length >= 5);

  const daysUntilEnoughData = $derived(() => {
    if (!stats?.requests?.by_day) return 7;
    return Math.max(0, 7 - stats.requests.by_day.length);
  });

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
    });
  });

  // Translations
  const title = $derived.by(() => t(m.stats_title));
  const subtitle = $derived.by(() => t(m.stats_subtitle));
  const notEnabledTitle = $derived.by(() => t(m.stats_notEnabled_title));
  const notEnabledDescription = $derived.by(() => t(m.stats_notEnabled_description));

  // Detailed analytics navigation items
  const detailedPages = [
    {
      href: '/app/stats/images',
      icon: Image,
      title: 'Top Images',
      description: 'Most requested images and detailed analytics',
    },
    {
      href: '/app/stats/albums',
      icon: Folder,
      title: 'Top Albums',
      description: 'Album performance and request distribution',
    },
    {
      href: '/app/stats/referrers',
      icon: Globe,
      title: 'Referrers',
      description: 'Traffic sources and referrer analytics',
    },
    {
      href: '/app/stats/countries',
      icon: MapPin,
      title: 'Geographic Analytics',
      description: 'Country-level traffic analysis and trends',
    },
    {
      href: '/app/stats/variants',
      icon: PieChart,
      title: 'Variants & Bandwidth',
      description: 'Image variant usage and efficiency metrics',
    },
    {
      href: '/app/stats/flows',
      icon: GitBranch,
      title: 'Request Flows',
      description: 'Detailed request flow visualization',
    },
  ];
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold">{title}</h1>
        <p class="text-base-content/60 mt-1">{subtitle}</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if loading}
    <EmptyState
      loading={true}
      title={t(m.stats_loadingAnalytics)}
      description="Fetching your usage statistics"
      variant="info"
      showCard={true}
    />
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
      description="Your analytics are set up and collecting data. But we need at least a week of data to show you your trends. Check back in {daysUntilEnoughData()} days."
      variant="info"
      showCard={true}
    />
  {:else}
    <!-- Key Metrics Overview -->
    <MetricsOverview {stats} {previousStats} {loading} />

    <!-- Traffic and Geographic Distribution -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
      <TrafficChart {stats} {loading} days={selectedPeriod} />
      <GeographicDistribution {stats} {loading} />
    </div>

    <!-- Top Referrers and Bandwidth Efficiency -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
      <TopReferrersSection {stats} {loading} limit={5} showViewAll={true} compact={true} />
      <BandwidthEfficiencyCard {stats} {loading} />
    </div>

    <!-- Detailed Analytics Navigation -->
    <div class="mb-6">
      <h2 class="text-2xl font-bold mb-4">Detailed Analytics</h2>
      <p class="text-base-content/60 mb-4">
        Explore in-depth analytics across different aspects of your CDN usage
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each detailedPages as page}
          {@const Icon = page.icon}
          <a
            href={page.href}
            class="card bg-base-200 hover:bg-base-300 transition-colors shadow-sm group"
          >
            <div class="card-body p-5">
              <div class="flex items-start justify-between mb-3">
                <div
                  class="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-content transition-colors"
                >
                  <Icon class="w-5 h-5" />
                </div>
                <ArrowRight
                  class="w-4 h-4 text-base-content/40 group-hover:text-primary transition-colors"
                />
              </div>
              <h3 class="text-lg font-semibold mb-1">{page.title}</h3>
              <p class="text-sm text-base-content/60">{page.description}</p>
            </div>
          </a>
        {/each}
      </div>
    </div>
  {/if}
</div>
