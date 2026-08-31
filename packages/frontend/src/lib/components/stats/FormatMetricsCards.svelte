<script lang="ts">
  /**
   * FormatMetricsCards Component
   *
   * Displays 3 KPI cards showing key format statistics:
   * - Modern format adoption percentage
   * - Average format efficiency
   * - Best performing format
   */

  import { Zap, TrendingDown, Award } from '@lucide/svelte';
  import MetricCard from '$lib/components/charts/MetricCard.svelte';
  import type { FormatInsights } from '$lib/utils/format-helpers';
  const {
    insights,
    loading = false,
  }: {
    insights: FormatInsights | null;
    loading?: boolean;
  } = $props();

  const modernAdoptionValue = $derived(insights ? `${insights.modernAdoption.toFixed(0)}%` : '0%');

  const efficiencyValue = $derived(insights ? `${insights.avgEfficiency.toFixed(0)}%` : '0%');

  const bestFormatValue = $derived(insights?.bestFormat?.toUpperCase() || 'N/A');
</script>

<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
  <MetricCard
    icon={Zap}
    title="Modern Format Adoption"
    value={modernAdoptionValue}
    description="Requests using WebP/AVIF"
    {loading}
  />

  <MetricCard
    icon={TrendingDown}
    title="Format Efficiency"
    value={efficiencyValue}
    description="Average efficiency score"
    {loading}
  />

  <MetricCard
    icon={Award}
    title="Best Performer"
    value={bestFormatValue}
    description="Most efficient format"
    {loading}
  />
</div>
