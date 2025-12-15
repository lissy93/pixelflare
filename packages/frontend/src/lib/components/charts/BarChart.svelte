<script lang="ts">
  /**
   * BarChart Component
   *
   * Horizontal bar chart for rankings and comparisons.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { getTopN } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    title,
    loading = false,
    height = '300px',
    formatter,
    topN,
  }: {
    data: Array<{ name: string; value: number }>;
    title?: string;
    loading?: boolean;
    height?: string;
    formatter?: (value: number) => string;
    topN?: number;
  } = $props();

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();
    const chartData = topN ? getTopN(data, (item) => item.value, topN) : data;

    return {
      ...baseOptions,
      title: title
        ? {
            text: title,
            left: 'center',
            textStyle: {
              fontSize: 14,
              fontWeight: 'normal',
              color: baseOptions.textStyle?.color,
            },
          }
        : undefined,
      tooltip: {
        ...baseOptions.tooltip,
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          const param = Array.isArray(p) ? p[0] : p;
          const value = formatter ? formatter(param.value) : param.value;
          return `${param.name}: <b>${value}</b>`;
        },
      },
      grid: {
        ...baseOptions.grid,
        left: '20%',
        right: '10%',
      },
      xAxis: {
        type: 'value',
        axisLabel: {
          formatter: formatter || ((value: number) => value.toString()),
          color: theme.baseContent,
        },
        splitLine: {
          lineStyle: {
            color: theme.base300,
          },
        },
      },
      yAxis: {
        type: 'category',
        data: chartData.map((item) => item.name),
        axisLabel: {
          color: theme.baseContent,
        },
        axisTick: {
          show: false,
        },
      },
      series: [
        {
          type: 'bar',
          data: chartData.map((item) => item.value),
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
            color: theme.primary,
          },
          emphasis: {
            itemStyle: {
              color: theme.secondary,
            },
          },
        },
      ],
    };
  });
</script>

{#if loading}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else if data.length === 0}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <p class="text-base-content/60">{t(m.charts_no_data)}</p>
  </div>
{:else}
  <div
    class="rounded-lg"
    style="height: {height}"
    use:echartsAction={{ option: chartOption }}
  ></div>
{/if}
