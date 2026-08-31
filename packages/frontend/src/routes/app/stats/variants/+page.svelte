<script lang="ts">
  /**
   * Variant & Bandwidth Analysis Page
   *
   * Comprehensive variant usage analytics with detailed breakdowns,
   * optimization metrics, and actionable recommendations
   */

  import { untrack } from 'svelte';
  import { CircleAlert, ArrowLeft } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import type { ImageFlowData } from '$lib/api/client';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import VariantStatsOverview from '$lib/components/stats/variants/VariantStatsOverview.svelte';
  import VariantUsageTimeline from '$lib/components/stats/variants/VariantUsageTimeline.svelte';
  import PresetVariantGrid from '$lib/components/stats/variants/PresetVariantGrid.svelte';
  import DynamicVariantsSection from '$lib/components/stats/variants/DynamicVariantsSection.svelte';
  import BandwidthOptimizationPanel from '$lib/components/stats/variants/BandwidthOptimizationPanel.svelte';
  import VariantBreakdownTable from '$lib/components/stats/variants/VariantBreakdownTable.svelte';
  import VariantComparisonChart from '$lib/components/stats/variants/VariantComparisonChart.svelte';
  import FormatAnalysisSection from '$lib/components/stats/FormatAnalysisSection.svelte';
  import { loadCurrentUsageStats, loadImageFlows } from '$lib/utils/stats-loader';
  import { handleWarn } from '$lib/utils/errors';
  import {
    classifyVariants,
    calculateVariantSummary,
    type VariantClassification,
    type VariantSummary,
  } from '$lib/utils/variant-helpers';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let stats = $state<UsageStatsResource | null>(null);
  let flowsData = $state<ImageFlowData[] | null>(null);

  const statsWithFlows = $derived.by(() => {
    if (!stats || !flowsData) return stats;
    return {
      ...stats,
      image_flow: flowsData,
    };
  });

  const classification = $derived<VariantClassification>(classifyVariants(statsWithFlows));
  const summary = $derived<VariantSummary>(calculateVariantSummary(classification, statsWithFlows));

  async function loadData() {
    loading = true;
    error = null;
    try {
      const [statsResult, flowsResult] = await Promise.all([
        loadCurrentUsageStats(selectedPeriod, ['variant', 'format']),
        loadImageFlows(selectedPeriod),
      ]);
      stats = statsResult.currentStats;
      flowsData = flowsResult.flows;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load statistics';
      handleWarn(err, { operation: 'Load variant stats', component: 'VariantStatsPage' });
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
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between flex-wrap gap-4">
      <div>
        <div class="flex items-center gap-3 mb-1">
          <a href="/app/stats" class="btn btn-ghost btn-sm btn-square">
            <ArrowLeft class="w-4 h-4" />
          </a>
          <h1 class="text-3xl font-bold flex items-center gap-2">Variant & Bandwidth Analysis</h1>
        </div>
        <p class="text-base-content/60 ml-14">
          Variant usage, bandwidth optimization and performance insights
        </p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if error}
    <EmptyState icon={CircleAlert} title="Error loading data" description={error} showCard={true} />
  {:else if !stats && !loading}
    <EmptyState
      icon={CircleAlert}
      title="No variant data"
      description="No variant bandwidth data available for this period. Data will appear once images are accessed."
      showCard={true}
    />
  {:else if stats && !classification.all.length && !loading}
    <EmptyState
      icon={CircleAlert}
      title="No variant data"
      description="No variant bandwidth data available for this period. Data will appear once images are accessed."
      showCard={true}
    />
  {:else}
    <!-- Stats Overview Cards -->
    <VariantStatsOverview {summary} {classification} {loading} />

    <!-- Usage Timeline -->
    <VariantUsageTimeline stats={statsWithFlows} {loading} />

    <!-- Format Analysis -->
    <FormatAnalysisSection stats={statsWithFlows} {loading} />

    <!-- Preset and Dynamic Variants Side-by-Side -->
    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
      <div class="lg:col-span-3">
        <PresetVariantGrid presets={classification.presets} {loading} />
      </div>
      <div class="lg:col-span-2">
        <DynamicVariantsSection dynamic={classification.dynamic} {loading} />
      </div>
    </div>

    <!-- Bandwidth Optimization Panel -->
    <BandwidthOptimizationPanel {summary} {classification} {loading} />

    <!-- Detailed Breakdown Table -->
    <VariantBreakdownTable variants={classification.all} {loading} />

    <!-- Variant Comparison Chart -->
    <VariantComparisonChart variants={classification.all} {loading} />
  {/if}
</div>
