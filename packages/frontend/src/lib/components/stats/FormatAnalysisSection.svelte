<script lang="ts">
  /**
   * FormatAnalysisSection Component
   *
   * Main container for image format statistics visualization.
   * Includes:
   * - KPI cards (modern adoption, efficiency, best format)
   * - Dual donut chart (requests vs bandwidth)
   * - Format comparison table
   * - Bandwidth savings calculator
   * - Actionable recommendations
   */

  import { ImageIcon, Lightbulb } from 'lucide-svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import FormatMetricsCards from './FormatMetricsCards.svelte';
  import FormatDistributionDonut from './FormatDistributionDonut.svelte';
  import FormatComparisonTable from './FormatComparisonTable.svelte';
  import FormatSavingsCalculator from './FormatSavingsCalculator.svelte';
  import {
    calculateFormatMetrics,
    calculateFormatSavings,
    generateFormatInsights,
  } from '$lib/utils/format-helpers';

  const {
    stats,
    loading = false,
  }: {
    stats: UsageStatsResource | null;
    loading?: boolean;
  } = $props();

  const formatMetrics = $derived(calculateFormatMetrics(stats));
  const formatSavings = $derived(calculateFormatSavings(formatMetrics));
  const formatInsights = $derived(generateFormatInsights(formatMetrics));

  const hasData = $derived(formatMetrics.length > 0);

  const alertClass = $derived.by(() => {
    if (!formatInsights) return 'alert-info';
    switch (formatInsights.recommendationLevel) {
      case 'excellent':
        return 'alert-success';
      case 'good':
        return 'alert-info';
      case 'needs-improvement':
        return 'alert-warning';
      case 'poor':
        return 'alert-error';
      default:
        return 'alert-info';
    }
  });
</script>

<div class="mb-8">
  <div class="flex items-center justify-between mb-4">
    <h2 class="card-title flex items-center gap-2">
      <ImageIcon class="w-5 h-5" />
      Image Format Analysis
    </h2>
  </div>

  {#if loading}
    <div class="skeleton h-96 w-full rounded-lg"></div>
  {:else if !hasData}
    <div class="flex flex-col items-center justify-center py-12 text-base-content/60">
      <ImageIcon class="w-16 h-16 mb-4 opacity-30" />
      <p class="text-lg font-semibold mb-2">No Format Data Available</p>
      <p class="text-sm">Format statistics will appear once you start serving images</p>
    </div>
  {:else}
    <!-- KPI Cards -->
    <div class="mb-6">
      <FormatMetricsCards insights={formatInsights} {loading} />
    </div>

    <!-- Main Visualization Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <!-- Format Distribution Donut -->
      <div class="bg-base-200 rounded p-3">
        <h3 class="text-sm font-semibold mb-3 text-base-content/70">Format Distribution</h3>
        <FormatDistributionDonut metrics={formatMetrics} {loading} />
      </div>

      <!-- Format Comparison Table -->
      <div class="bg-base-200 rounded p-3">
        <h3 class="text-sm font-semibold mb-3 text-base-content/70">Format Performance</h3>
        <FormatComparisonTable metrics={formatMetrics} {loading} />
      </div>
    </div>

    <!-- Savings Calculator -->
    <div class="mb-6">
      <FormatSavingsCalculator savings={formatSavings} {loading} />
    </div>

    <!-- Recommendations -->
    <div class="divider"></div>
    <div class="alert {alertClass}">
      <Lightbulb class="w-5 h-5 flex-shrink-0" />
      <div class="flex-1">
        <p class="font-semibold text-sm">{formatInsights?.recommendationMessage}</p>
        {#if formatInsights && formatInsights.actionItems.length > 0}
          <ul class="text-xs mt-2 space-y-1 list-disc list-inside">
            {#each formatInsights.actionItems as item}
              <li>{item}</li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>

    <!-- Best Practices Tips -->
    <div class="mt-4 p-4 bg-base-300 rounded-lg">
      <p class="text-xs font-semibold mb-2 text-base-content/70">Format Optimization Tips</p>
      <ul class="text-xs text-base-content/60 space-y-1">
        <li>
          • Use <code class="text-xs">&lt;picture&gt;</code> elements with multiple format sources
        </li>
        <li>• Serve AVIF to Chrome/Firefox, WebP to Safari, with JPEG fallback</li>
        <li>• Enable automatic format conversion on your CDN for best compatibility</li>
        <li>• Test with different quality settings to balance size and visual quality</li>
        <li>• Monitor format adoption trends to ensure your optimization strategy stays current</li>
      </ul>
    </div>
  {/if}
</div>
