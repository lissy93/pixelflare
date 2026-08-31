<script lang="ts">
  /**
   * VariantStatsOverview Component
   *
   * Displays key variant metrics in card format with loading skeletons
   */

  import { Layers, TrendingUp, Zap, Award } from '@lucide/svelte';
  import type { VariantSummary, VariantClassification } from '$lib/utils/variant-helpers';
  import { formatBytes, formatNumber } from '$lib/utils/format';

  const {
    summary,
    classification,
    loading = false,
  }: {
    summary: VariantSummary | null;
    classification: VariantClassification;
    loading?: boolean;
  } = $props();

  const mostUsedVariant = $derived(classification.all[0] || null);

  // Determine optimization level color
  const optimizationColor = $derived.by(() => {
    if (!summary) return 'info';
    if (summary.optimizationScore >= 80) return 'green';
    if (summary.optimizationScore >= 60) return 'primary';
    if (summary.optimizationScore >= 40) return 'red';
    if (summary.optimizationScore >= 20) return 'yellow';
    return 'error';
  });
</script>

<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
  <!-- Total Variants Card -->
  <div class="card bg-base-200 shadow-sm">
    <div class="card-body p-5">
      {#if loading}
        <div class="skeleton h-10 w-10 rounded-lg mb-3"></div>
        <div class="skeleton h-4 w-20 mb-2"></div>
        <div class="skeleton h-8 w-16 mb-1"></div>
        <div class="skeleton h-3 w-full"></div>
      {:else}
        <div class="p-2 rounded-lg bg-primary/10 text-primary w-fit mb-3">
          <Layers class="w-6 h-6" />
        </div>
        <p class="text-sm text-base-content/60">Total Variants</p>
        <p class="text-3xl font-bold">{summary?.totalVariants || 0}</p>
        <p class="text-xs text-base-content/50">
          {summary?.presetCount || 0} preset • {summary?.dynamicCount || 0} custom
        </p>
      {/if}
    </div>
  </div>

  <!-- Most Used Variant Card -->
  <div class="card bg-base-200 shadow-sm">
    <div class="card-body p-5">
      {#if loading}
        <div class="skeleton h-10 w-10 rounded-lg mb-3"></div>
        <div class="skeleton h-4 w-24 mb-2"></div>
        <div class="skeleton h-8 w-20 mb-1"></div>
        <div class="skeleton h-3 w-full"></div>
      {:else}
        <div class="p-2 rounded-lg bg-accent/10 text-accent w-fit mb-3">
          <TrendingUp class="w-6 h-6" />
        </div>
        <p class="text-sm text-base-content/60">Most Used</p>
        <p class="text-2xl font-bold truncate" title={summary?.mostUsedVariant}>
          {summary?.mostUsedVariant || 'N/A'}
        </p>
        <p class="text-xs text-base-content/50">
          {#if mostUsedVariant}
            {formatNumber(mostUsedVariant.requests)} requests ({mostUsedVariant.requestsPercent.toFixed(
              1
            )}%)
          {:else}
            No data
          {/if}
        </p>
      {/if}
    </div>
  </div>

  <!-- Bandwidth Saved Card -->
  <div class="card bg-base-200 shadow-sm">
    <div class="card-body p-5">
      {#if loading}
        <div class="skeleton h-10 w-10 rounded-lg mb-3"></div>
        <div class="skeleton h-4 w-28 mb-2"></div>
        <div class="skeleton h-8 w-24 mb-1"></div>
        <div class="skeleton h-3 w-full"></div>
      {:else}
        <div class="p-2 rounded-lg bg-success/10 text-success w-fit mb-3">
          <Zap class="w-6 h-6" />
        </div>
        <p class="text-sm text-base-content/60">Bandwidth Saved</p>
        <p class="text-3xl font-bold">{formatBytes(summary?.bandwidthSaved || 0)}</p>
        <p class="text-xs text-base-content/50">vs. all original</p>
      {/if}
    </div>
  </div>

  <!-- Optimization Score Card -->
  <div class="card bg-base-200 shadow-sm">
    <div class="card-body p-5">
      {#if loading}
        <div class="skeleton h-10 w-10 rounded-lg mb-3"></div>
        <div class="skeleton h-4 w-32 mb-2"></div>
        <div class="skeleton h-8 w-16 mb-1"></div>
        <div class="skeleton h-3 w-full"></div>
      {:else}
        <div
          class="p-2 rounded-lg bg-base-300/30 bg-{optimizationColor}/20 text-{optimizationColor} w-fit mb-3"
        >
          <Award class="w-6 h-6" />
        </div>
        <p class="text-sm text-base-content/60">Optimization Score</p>
        <p class="text-3xl font-bold">
          {summary?.optimizationScore || 0}<span class="text-xl">%</span>
        </p>
        <p class="text-xs text-base-content/50">
          {#if !summary || summary.optimizationScore === 0}
            No data available
          {:else if summary.optimizationScore >= 80}
            Excellent!
          {:else if summary.optimizationScore >= 60}
            Good
          {:else if summary.optimizationScore >= 40}
            Needs improvement
          {:else}
            Poor
          {/if}
        </p>
      {/if}
    </div>
  </div>
</div>
