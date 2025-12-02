<script lang="ts">
  /**
   * SparkBar Component
   *
   * Compact sparkline bar chart for showing trends in small spaces.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatChartDate } from '$lib/utils/chart-formatters';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
    height = '60px',
    formatter,
    unit = '',
  }: {
    data: Array<{ date: string; value: number }>;
    loading?: boolean;
    height?: string;
    formatter?: (value: number) => string;
    unit?: string;
  } = $props();

  const chartOption = $derived.by((): EChartsOption => {
    const theme = getEChartsTheme();

    return {
      backgroundColor: 'transparent',
      grid: {
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.primary,
        borderColor: theme.primary,
        textStyle: {
          color: theme.primaryContent,
        },
        axisPointer: {
          type: 'shadow',
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          const param = Array.isArray(p) ? p[0] : p;
          const formattedDate = formatChartDate(param.name, 'short');
          const formattedValue = formatter ? formatter(param.value) : param.value.toLocaleString();
          const valueWithUnit = unit ? `${formattedValue} ${unit}` : formattedValue;
          return `${formattedDate}<br><strong>${valueWithUnit}</strong>`;
        },
      },
      xAxis: {
        type: 'category',
        data: data.map((item) => item.date),
        show: false,
      },
      yAxis: {
        type: 'value',
        show: false,
      },
      series: [
        {
          type: 'bar',
          data: data.map((item) => item.value),
          itemStyle: {
            borderRadius: [2, 2, 0, 0],
            color: theme.primary,
          },
          emphasis: {
            itemStyle: {
              color: theme.accent,
            },
          },
          barWidth: '80%',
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
    <p class="text-xs text-base-content/60">No data</p>
  </div>
{:else}
  <div class="rounded" style="height: {height}" use:echartsAction={{ option: chartOption }}></div>
{/if}
