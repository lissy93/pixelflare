<script lang="ts">
  /**
   * VariantComparisonChart Component
   *
   * Side-by-side comparison of selected variants
   */

  import { GitCompareArrows, ChevronDown, ChevronUp } from '@lucide/svelte';
  import type { VariantMetrics } from '$lib/utils/variant-helpers';
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import type { EChartsOption } from 'echarts';

  const {
    variants,
    loading = false,
  }: {
    variants: VariantMetrics[];
    loading?: boolean;
  } = $props();

  let selectedVariants = $state<string[]>([]);
  let showAllVariants = $state(false);
  const initialVariantLimit = 12;

  const displayedVariants = $derived(
    showAllVariants ? variants : variants.slice(0, initialVariantLimit)
  );
  const hasMoreVariants = $derived(variants.length > initialVariantLimit);

  // Pre-select top 4 variants
  $effect(() => {
    if (variants.length > 0 && selectedVariants.length === 0) {
      selectedVariants = variants.slice(0, Math.min(4, variants.length)).map((v) => v.name);
    }
  });

  const comparisonData = $derived(variants.filter((v) => selectedVariants.includes(v.name)));

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    if (comparisonData.length === 0) {
      return baseOptions;
    }

    const variantNames = comparisonData.map((v) => v.name);

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: { color: theme.neutralContent },
      },
      legend: {
        orient: 'horizontal',
        bottom: 0,
        textStyle: { color: theme.baseContent },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        top: '10%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: variantNames,
        axisLabel: {
          color: theme.baseContent,
          rotate: variantNames.length > 3 ? 25 : 0,
        },
        axisLine: {
          lineStyle: { color: theme.neutral },
        },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Requests',
          position: 'left',
          axisLabel: {
            color: theme.baseContent,
            formatter: (value: number) => formatNumber(value),
          },
          axisLine: {
            lineStyle: { color: theme.primary },
          },
          splitLine: {
            lineStyle: { color: theme.neutral, opacity: 0.2 },
          },
        },
        {
          type: 'value',
          name: 'Bandwidth',
          position: 'right',
          axisLabel: {
            color: theme.baseContent,
            formatter: (value: number) => formatBytes(value),
          },
          axisLine: {
            lineStyle: { color: theme.secondary },
          },
          splitLine: {
            show: false,
          },
        },
      ],
      series: [
        {
          name: 'Requests',
          type: 'bar',
          yAxisIndex: 0,
          data: comparisonData.map((v) => v.requests),
          itemStyle: { color: theme.primary },
          emphasis: {
            itemStyle: { color: theme.primary },
          },
          tooltip: {
            formatter: (params: unknown) => {
              const p = params as { name: string; value: number };
              return `<b>${p.name}</b><br/>Requests: ${formatNumber(p.value)}`;
            },
          },
        },
        {
          name: 'Bandwidth',
          type: 'bar',
          yAxisIndex: 1,
          data: comparisonData.map((v) => v.bandwidth),
          itemStyle: { color: theme.secondary },
          emphasis: {
            itemStyle: { color: theme.secondary },
          },
          tooltip: {
            formatter: (params: unknown) => {
              const p = params as { name: string; value: number };
              return `<b>${p.name}</b><br/>Bandwidth: ${formatBytes(p.value)}`;
            },
          },
        },
      ],
    };
  });

  function toggleVariant(variantName: string) {
    if (selectedVariants.includes(variantName)) {
      selectedVariants = selectedVariants.filter((v) => v !== variantName);
    } else {
      if (selectedVariants.length < 4) {
        selectedVariants = [...selectedVariants, variantName];
      }
    }
  }
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title flex items-center gap-2 mb-4">
      <GitCompareArrows class="w-5 h-5" />
      Variant Comparison
    </h2>

    {#if loading}
      <div class="skeleton h-80 w-full"></div>
    {:else if variants.length === 0}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">No variants available for comparison</p>
      </div>
    {:else}
      <!-- Variant Selector -->
      <div class="mb-4">
        <p class="text-sm text-base-content/60 mb-2">
          Select up to 4 variants to compare (click to toggle):
        </p>
        <div class="flex flex-wrap gap-2">
          {#each displayedVariants as variant}
            <button
              class="btn btn-sm {selectedVariants.includes(variant.name) ? 'btn-primary' : ''}"
              onclick={() => toggleVariant(variant.name)}
              disabled={!selectedVariants.includes(variant.name) && selectedVariants.length >= 4}
            >
              {variant.name}
              {#if variant.type === 'dynamic'}
                <span class="badge badge-accent badge-xs ml-1">Custom</span>
              {/if}
            </button>
          {/each}
        </div>

        {#if hasMoreVariants}
          <button
            class="btn btn-ghost btn-sm mt-2"
            onclick={() => (showAllVariants = !showAllVariants)}
          >
            {#if showAllVariants}
              <ChevronUp class="w-4 h-4" />
              Show Less
            {:else}
              <ChevronDown class="w-4 h-4" />
              Show More ({variants.length - initialVariantLimit} more)
            {/if}
          </button>
        {/if}
      </div>

      <!-- Comparison Chart -->
      {#if comparisonData.length === 0}
        <div class="flex items-center justify-center h-80 bg-base-100 rounded-lg">
          <p class="text-base-content/60">Select variants above to compare</p>
        </div>
      {:else}
        <div style="height: 320px" use:echartsAction={{ option: chartOption }}></div>

        <!-- Comparison Table -->
        <div class="mt-4 overflow-x-auto">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>Variant</th>
                <th class="text-right">Requests</th>
                <th class="text-right">Bandwidth</th>
                <th class="text-right">Avg/Request</th>
              </tr>
            </thead>
            <tbody>
              {#each comparisonData as variant}
                <tr>
                  <td>
                    <span class="font-medium">{variant.name}</span>
                    <span
                      class="badge badge-{variant.type === 'preset'
                        ? 'primary'
                        : 'accent'} badge-xs ml-2"
                    >
                      {variant.type === 'preset' ? 'Preset' : 'Custom'}
                    </span>
                  </td>
                  <td class="text-right tabular-nums">{formatNumber(variant.requests)}</td>
                  <td class="text-right tabular-nums">{formatBytes(variant.bandwidth)}</td>
                  <td class="text-right tabular-nums">{formatBytes(variant.avgBytesPerRequest)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    {/if}
  </div>
</div>
