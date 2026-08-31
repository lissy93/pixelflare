<script lang="ts">
  /**
   * BandwidthOptimizationPanel Component
   *
   * Comprehensive bandwidth efficiency metrics and optimization recommendations
   */

  import { Zap, TrendingDown, Lightbulb, CheckCircle2, AlertCircle, Info } from '@lucide/svelte';
  import type { VariantSummary, VariantClassification } from '$lib/utils/variant-helpers';
  import { getOptimizationRecommendation } from '$lib/utils/variant-helpers';
  import { formatBytes } from '$lib/utils/format';
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import type { EChartsOption } from 'echarts';

  const {
    summary,
    classification,
    loading = false,
  }: {
    summary: VariantSummary | null;
    classification: VariantClassification;
    loading?: boolean;
  } = $props();

  const recommendation = $derived(
    summary && classification ? getOptimizationRecommendation(summary, classification) : null
  );

  const levelIcon = $derived.by(() => {
    if (!recommendation) return Info;
    switch (recommendation.level) {
      case 'excellent':
        return CheckCircle2;
      case 'good':
        return CheckCircle2;
      case 'needs-improvement':
        return AlertCircle;
      case 'poor':
        return AlertCircle;
      default:
        return Info;
    }
  });

  const levelColor = $derived.by(() => {
    if (!recommendation) return 'info';
    switch (recommendation.level) {
      case 'excellent':
        return 'success';
      case 'good':
        return 'primary';
      case 'needs-improvement':
        return 'warning';
      case 'poor':
        return 'error';
      default:
        return 'info';
    }
  });

  // Pie chart for request distribution
  const pieChartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    if (!summary || !classification.all.length) return baseOptions;

    const original = classification.all.find((v) => v.name === 'original');
    const originalRequests = original?.requests || 0;
    const optimizedRequests = classification.totalRequests - originalRequests;

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: { color: theme.neutralContent },
      },
      series: [
        {
          type: 'pie',
          radius: '70%',
          center: ['50%', '50%'],
          data: [
            {
              name: 'Optimized (variants)',
              value: optimizedRequests,
              itemStyle: { color: theme.success },
            },
            {
              name: 'Unoptimized (original)',
              value: originalRequests,
              itemStyle: { color: theme.error },
            },
          ],
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
          label: {
            show: true,
            formatter: '{d}%',
            color: theme.baseContent,
          },
        },
      ],
    };
  });

  // Calculate hypothetical vs actual bandwidth
  const bandwidthComparison = $derived.by(() => {
    if (!summary || !classification.all.length) return null;

    const original = classification.all.find((v) => v.name === 'original');
    const originalAvgBytes = original?.avgBytesPerRequest || 0;
    const hypothetical = originalAvgBytes * classification.totalRequests;
    const actual = classification.totalBandwidth;

    return {
      hypothetical,
      actual,
      saved: hypothetical - actual,
      savingsPercent: hypothetical > 0 ? ((hypothetical - actual) / hypothetical) * 100 : 0,
    };
  });
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title flex items-center gap-2 mb-4">
      <Zap class="w-5 h-5" />
      Optimization Insights
    </h2>

    {#if loading}
      <div class="skeleton h-64 w-full"></div>
    {:else if !summary || !classification.all.length}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">No optimization data available</p>
      </div>
    {:else}
      <!-- Efficiency Metrics Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <!-- Optimization Score -->
        <div class="stat bg-base-100 rounded-lg p-4">
          <div class="stat-figure text-{levelColor} hidden sm:block">
            <div
              class="radial-progress text-{levelColor}"
              style="--value:{summary.optimizationScore}; --size:3.5rem; --thickness:0.35rem"
              role="progressbar"
            >
              <span class="text-xs font-bold">{summary.optimizationScore}%</span>
            </div>
          </div>
          <div class="stat-title text-sm">Optimization Score</div>
          <div class="stat-value text-{levelColor} text-2xl sm:text-3xl">
            {summary.optimizationScore}%
          </div>
          <div class="stat-desc text-xs">
            {summary.optimizationScore >= 80
              ? 'Excellent optimization!'
              : summary.optimizationScore >= 60
                ? 'Good performance'
                : summary.optimizationScore >= 40
                  ? 'Room for improvement'
                  : 'Needs optimization'}
          </div>
        </div>

        <!-- Bandwidth Saved -->
        <div class="stat bg-base-100 rounded-lg p-4">
          <div class="stat-figure text-success hidden sm:block">
            <TrendingDown class="w-7 h-7" />
          </div>
          <div class="stat-title text-sm">Bandwidth Saved</div>
          <div class="stat-value text-success text-2xl sm:text-3xl">
            {formatBytes(summary.bandwidthSaved)}
          </div>
          {#if bandwidthComparison}
            <div class="stat-desc text-xs">
              {bandwidthComparison?.savingsPercent.toFixed(1)}% reduction vs. all original
            </div>
          {/if}
        </div>

        <!-- Request Distribution Pie Chart -->
        <div class="stat bg-base-100 rounded-lg p-4">
          <div class="stat-title text-sm mb-2">Request Distribution</div>
          <div style="height: 120px" use:echartsAction={{ option: pieChartOption }}></div>
        </div>
      </div>

      <!-- Bandwidth Comparison Chart -->
      {#if bandwidthComparison}
        {@const comparison = bandwidthComparison}
        <div class="mb-6">
          <h3 class="text-sm font-semibold mb-3">Bandwidth Usage</h3>
          <div class="flex items-center gap-3">
            <div class="flex-1">
              <div class="flex justify-between text-xs mb-2">
                <div class="flex items-center gap-2">
                  <span class="w-3 h-3 rounded-full bg-success"></span>
                  <span>Actual: {formatBytes(comparison.actual)}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="w-3 h-3 rounded-full bg-error/40"></span>
                  <span>Saved: {formatBytes(comparison.saved)}</span>
                </div>
              </div>
              <div class="bg-base-300 rounded-full h-4 overflow-hidden flex">
                <div
                  class="bg-success h-full transition-all"
                  style="width: {100 - comparison.savingsPercent}%"
                  title="Actual bandwidth: {formatBytes(comparison.actual)}"
                ></div>
                <div
                  class="bg-error/40 h-full transition-all"
                  style="width: {comparison.savingsPercent}%"
                  title="Bandwidth saved: {formatBytes(comparison.saved)}"
                ></div>
              </div>
              <div class="text-xs text-base-content/60 mt-1 text-center">
                {comparison.savingsPercent.toFixed(1)}% bandwidth reduction vs. all original
              </div>
            </div>
          </div>
        </div>
      {/if}

      <!-- Recommendations -->
      {#if recommendation}
        {@const Icon = levelIcon}
        {@const originalPercent =
          classification.all.find((v) => v.name === 'original')?.requestsPercent || 0}
        <div class="divider"></div>

        <div class="alert alert-{levelColor}">
          <Icon class="w-5 h-5 flex-shrink-0" />
          <div class="text-sm">
            {#if recommendation.level === 'excellent' || recommendation.level === 'good'}
              Great job! {(100 - originalPercent).toFixed(0)}% of requests use optimized variants,
              keeping bandwidth usage efficient.
            {:else}
              {originalPercent.toFixed(0)}% of requests use unoptimized images—speed up your site by
              requesting preset variants like
              <code class="text-xs bg-base-300/10 px-1 rounded">/w512</code>,
              <code class="text-xs bg-base-300/10 px-1 rounded">/w1024</code>, or
              <code class="text-xs bg-base-300/10 px-1 rounded">/thumb</code>.
            {/if}
          </div>
        </div>
      {/if}

      <!-- Best Practices -->
      <div class="mt-4 p-4 bg-info/10 rounded-lg">
        <div class="flex items-start gap-3">
          <Lightbulb class="w-5 h-5 text-info shrink-0 mt-0.5" />
          <div class="flex-1">
            <h4 class="text-sm font-semibold text-info mb-2">Optimization Tips</h4>
            <p>
              Pixelflare makes speeding up your website easy, by enabling you to fetch pre-cached
              optimized versions of your images
            </p>
            <ul class="text-xs text-base-content/70 space-y-1 list-disc list-inside">
              <li>
                Use <code class="text-xs bg-base-200 px-1 rounded">/thumb</code> for thumbnails and galleries—saves
                95%+ bandwidth
              </li>
              <li>
                Use preset sizes (like <code class="text-xs bg-base-200 px-1 rounded">/w256</code>
                and <code class="text-xs bg-base-200 px-1 rounded">/w512</code>) when possible, as
                these are pre-cached
              </li>
              <li>
                Only serve <code class="text-xs bg-base-200 px-1 rounded">/original</code> for downloads
                or full-quality viewing
              </li>
              <li>
                Use <code class="text-xs bg-base-200 px-1 rounded">srcset</code> attributes so browsers
                automatically pick the right size for your users
              </li>
              <li>Prefer modern formats like WebP and AVIF—they're 20-50% smaller than JPEG/PNG</li>
              <li>
                Add <code class="text-xs bg-base-200 px-1 rounded">loading="lazy"</code> to below-the-fold
                images to defer loading until needed
              </li>
              <li>
                Use <code class="text-xs bg-base-200 px-1 rounded">fetchpriority="high"</code> on your
                largest above-the-fold image to improve LCP
              </li>
              <li>
                Always specify <code class="text-xs bg-base-200 px-1 rounded">width</code> and
                <code class="text-xs bg-base-200 px-1 rounded">height</code> img attributes to prevent
                layout shift
              </li>
            </ul>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
