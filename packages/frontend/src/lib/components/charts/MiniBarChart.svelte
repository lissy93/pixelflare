<script lang="ts">
  /**
   * MiniBarChart Component
   *
   * Compact vertical bar chart for displaying simple distributions.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import {
    getEChartsTheme,
    getChartColorPalette,
    getChartColorPaletteLighter,
  } from '$lib/utils/echarts-theme';
  import { t, m } from '$lib/utils/language';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
    height = '120px',
    formatter,
  }: {
    data: Array<{ name: string; value: number }>;
    loading?: boolean;
    height?: string;
    formatter?: (value: number) => string;
  } = $props();

  const chartOption = $derived.by((): EChartsOption => {
    const theme = getEChartsTheme();
    const colors = getChartColorPalette();
    const lighterColors = getChartColorPaletteLighter();

    return {
      backgroundColor: 'transparent',
      grid: {
        left: 0,
        right: 0,
        top: 0,
        bottom: 20,
        containLabel: true,
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: {
          color: theme.neutralContent,
        },
        axisPointer: {
          type: 'shadow',
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          const param = Array.isArray(p) ? p[0] : p;
          const formattedValue = formatter ? formatter(param.value) : param.value.toLocaleString();
          return `${param.name}<br><strong>${formattedValue}</strong>`;
        },
      },
      xAxis: {
        type: 'category',
        data: data.map((item) => item.name),
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        axisLabel: {
          color: theme.baseContent,
          fontSize: 10,
        },
      },
      yAxis: {
        type: 'value',
        show: false,
      },
      series: [
        {
          type: 'bar',
          data: data.map((item, index) => ({
            value: item.value,
            itemStyle: {
              color: colors[index % colors.length],
              borderRadius: [4, 4, 0, 0],
            },
            emphasis: {
              itemStyle: {
                color: lighterColors[index % lighterColors.length],
              },
            },
          })),
          barWidth: '60%',
        },
      ],
    };
  });
</script>

{#if loading}
  <div class="flex items-center justify-center rounded bg-base-200" style="height: {height}">
    <span class="loading loading-spinner loading-sm text-primary"></span>
  </div>
{:else if data.length === 0}
  <div class="flex items-center justify-center rounded bg-base-200" style="height: {height}">
    <p class="text-xs text-base-content/60">{t(m.charts_no_data)}</p>
  </div>
{:else}
  <div class="rounded" style="height: {height}" use:echartsAction={{ option: chartOption }}></div>
{/if}
