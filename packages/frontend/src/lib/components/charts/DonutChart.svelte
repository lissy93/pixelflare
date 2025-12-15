<script lang="ts">
  /**
   * DonutChart Component
   *
   * Reusable donut/pie chart for displaying distribution data.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import {
    getEChartsBaseOptions,
    getEChartsTheme,
    getChartColorPalette,
    getChartColorPaletteLighter,
  } from '$lib/utils/echarts-theme';
  import { groupSmallSlices } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    title,
    loading = false,
    height = '300px',
    formatter,
    groupOthers = false,
    groupThreshold = 5,
    className = '',
  }: {
    data: Array<{ name: string; value: number }>;
    title?: string;
    loading?: boolean;
    height?: string;
    formatter?: (value: number) => string;
    groupOthers?: boolean;
    groupThreshold?: number;
    className?: string;
  } = $props();

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const chartData = groupOthers ? groupSmallSlices(data, groupThreshold) : data;
    const colors = getChartColorPalette();
    const lighterColors = getChartColorPaletteLighter();
    const theme = getEChartsTheme();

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
        trigger: 'item',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: {
          color: theme.neutralContent,
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          const value = formatter ? formatter(p.value) : p.value;
          return `${p.name}:<br><b>${value} requests</b> (${p.percent}%)`;
        },
      },
      legend: {
        show: false,
        orient: 'horizontal',
        right: '0%',
        top: 'center',
        textStyle: {
          color: theme.baseContent,
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['75%', '90%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          padAngle: 4,
          itemStyle: {
            borderRadius: 12,
            borderColor: baseOptions.backgroundColor,
            borderWidth: 2,
          },
          label: {
            show: false,
            position: 'center',
            color: theme.baseContent,
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold',
            },
            itemStyle: {
              color: theme.accent,
            },
          },
          labelLine: {
            show: true,
          },
          data: chartData.map((item, index) => ({
            ...item,
            itemStyle: {
              color: colors[index % colors.length],
            },
            emphasis: {
              itemStyle: {
                color: lighterColors[index % lighterColors.length],
              },
            },
          })),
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
    class="rounded-lg {className}"
    style="height: {height}"
    use:echartsAction={{ option: chartOption }}
  ></div>
{/if}
