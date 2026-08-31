<script lang="ts">
  /**
   * VariantUsageTimeline Component
   *
   * Time-series chart showing variant usage over time
   */

  import { BarChart3 } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { echartsAction } from '$lib/actions/echarts';
  import {
    getEChartsBaseOptions,
    getEChartsTheme,
    getChartColorPalette,
  } from '$lib/utils/echarts-theme';
  import { formatBytes } from '$lib/utils/format';
  import type { EChartsOption } from 'echarts';

  const {
    stats,
    loading = false,
  }: {
    stats: UsageStatsResource | null;
    loading?: boolean;
  } = $props();

  // Prepare chart data
  const chartData = $derived.by(() => {
    if (!stats?.bandwidth?.by_variant_by_day || stats.bandwidth.by_variant_by_day.length === 0) {
      return { dates: [], series: [] };
    }

    const dataByDate = new Map<string, Map<string, number>>();
    const variants = new Set<string>();

    // Group data by date and variant
    for (const item of stats.bandwidth.by_variant_by_day) {
      const variant = item.variant || 'original';
      variants.add(variant);

      if (!dataByDate.has(item.date)) {
        dataByDate.set(item.date, new Map());
      }
      dataByDate.get(item.date)!.set(variant, item.bytes);
    }

    const dates = Array.from(dataByDate.keys()).sort();
    const colors = getChartColorPalette();

    // Build series for each variant
    const series = Array.from(variants)
      .map((variant, index) => ({
        name: variant,
        data: dates.map((date) => dataByDate.get(date)?.get(variant) || 0),
        color: colors[index % colors.length],
      }))
      .sort((a, b) => {
        const aTotal = a.data.reduce((sum, v) => sum + v, 0);
        const bTotal = b.data.reduce((sum, v) => sum + v, 0);
        return bTotal - aTotal;
      });

    return { dates, series };
  });

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();
    const { dates, series } = chartData;

    if (dates.length === 0) {
      return baseOptions;
    }

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
        },
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: { color: theme.neutralContent },
        formatter: (params: unknown) => {
          if (!Array.isArray(params) || params.length === 0) return '';
          const date = (params[0] as { axisValue: string }).axisValue;

          // Filter to only show variants with non-zero values
          const nonZeroParams = params.filter((param) => {
            const p = param as { value: number };
            return p.value > 0;
          });

          // Limit to top 10 variants to keep tooltip manageable
          const topParams = nonZeroParams
            .sort((a, b) => {
              const aVal = (a as { value: number }).value;
              const bVal = (b as { value: number }).value;
              return bVal - aVal;
            })
            .slice(0, 10);

          let tooltip = `<b>${date}</b><br/>`;
          topParams.forEach((param) => {
            const p = param as { color: string; seriesName: string; value: number };
            tooltip += `<span style="display:inline-block;margin-right:5px;border-radius:10px;width:10px;height:10px;background-color:${p.color};"></span>`;
            tooltip += `${p.seriesName}: <b>${formatBytes(p.value)}</b><br/>`;
          });

          // Show indicator if there are more variants
          if (nonZeroParams.length > 10) {
            tooltip += `<span style="opacity:0.6;font-size:11px;">+ ${nonZeroParams.length - 10} more variants</span>`;
          }

          return tooltip;
        },
      },
      legend: {
        orient: 'horizontal',
        bottom: 0,
        textStyle: { color: theme.baseContent },
        type: 'scroll',
        pageButtonItemGap: 10,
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
        boundaryGap: false,
        data: dates,
        axisLabel: {
          color: theme.baseContent,
          rotate: 45,
        },
        axisLine: {
          lineStyle: { color: theme.neutral },
        },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: theme.baseContent,
          formatter: (value: number) => formatBytes(value),
        },
        axisLine: {
          lineStyle: { color: theme.neutral },
        },
        splitLine: {
          lineStyle: { color: theme.neutral, opacity: 0.2 },
        },
      },
      series: series.map((s) => ({
        name: s.name,
        type: 'line',
        stack: 'Total',
        areaStyle: { opacity: 0.6 },
        emphasis: {
          focus: 'series',
        },
        data: s.data,
        itemStyle: { color: s.color },
      })),
    };
  });
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4 flex-wrap gap-3">
      <h2 class="card-title flex items-center gap-2">
        <BarChart3 class="w-5 h-5" />
        Variant Usage Timeline
      </h2>

      <!-- View Mode Toggle (future enhancement for requests view) -->
      <!-- <div class="btn-group btn-group-sm">
        <button
          class="btn btn-sm {viewMode === 'bandwidth' ? 'btn-primary' : ''}"
          onclick={() => (viewMode = 'bandwidth')}
        >
          Bandwidth
        </button>
        <button
          class="btn btn-sm {viewMode === 'requests' ? 'btn-primary' : ''}"
          onclick={() => (viewMode = 'requests')}
        >
          Requests
        </button>
      </div> -->
    </div>

    {#if loading}
      <div class="skeleton h-80 w-full"></div>
    {:else if chartData.dates.length === 0}
      <div class="flex items-center justify-center h-80">
        <p class="text-base-content/60">No timeline data available</p>
      </div>
    {:else}
      <div style="height: 320px" use:echartsAction={{ option: chartOption }}></div>
    {/if}
  </div>
</div>
