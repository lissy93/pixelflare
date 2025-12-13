<script lang="ts">
  /**
   * DualAxisChart Component
   *
   * Line chart with dual y-axes for comparing two metrics over time.
   * Can toggle between line chart and stacked bar chart.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import {
    getEChartsBaseOptions,
    getEChartsTheme,
    getChartColorPalette,
  } from '$lib/utils/echarts-theme';
  import { formatChartDate } from '$lib/utils/chart-helpers';
  import { fillMissingDates } from '$lib/utils/chart-date-helpers';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
    height = '400px',
    leftFormatter,
    rightFormatter,
    variantData,
    days,
  }: {
    data: Array<{ date: string; requests: number; bandwidth: number }>;
    loading?: boolean;
    height?: string;
    leftFormatter?: (value: number) => string;
    rightFormatter?: (value: number) => string;
    variantData?: Array<{ date: string; variant: string; bytes: number }>;
    days?: number;
  } = $props();

  // Fill missing dates with zero values
  // If days is undefined, auto-infers range from data
  const filledData = $derived(fillMissingDates(data, days, { requests: 0, bandwidth: 0 }));

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();
    const colorPalette = getChartColorPalette();

    // Transform variant data for stacked bars
    const variantMap = new Map<string, Map<string, number>>();
    const allDates = new Set<string>();

    if (variantData && variantData.length > 0) {
      for (const item of variantData) {
        allDates.add(item.date);
        if (!variantMap.has(item.variant)) {
          variantMap.set(item.variant, new Map());
        }
        variantMap.get(item.variant)!.set(item.date, item.bytes);
      }
    }

    const dates = filledData.map((item) => formatChartDate(item.date));

    // Sort variants by total usage (most used first)
    const variantTotals = new Map<string, number>();
    for (const [variant, dateMap] of variantMap) {
      const total = Array.from(dateMap.values()).reduce((sum, val) => sum + val, 0);
      variantTotals.set(variant, total);
    }
    const variants = Array.from(variantMap.keys()).sort(
      (a, b) => (variantTotals.get(b) || 0) - (variantTotals.get(a) || 0)
    );

    // Build series array
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const series: any[] = [
      // Requests line
      {
        name: 'Requests',
        type: 'line',
        yAxisIndex: 0,
        data: filledData.map((item) => item.requests),
        smooth: true,
        lineStyle: {
          width: 2,
          color: theme.primary,
        },
        itemStyle: {
          color: theme.primary,
        },
        areaStyle: {
          opacity: 0.02,
        },
        emphasis: {
          focus: 'series' as const,
          lineStyle: {
            width: 2,
            color: theme.primary,
          },
          areaStyle: {
            opacity: 0.03,
          },
        },
      },
    ];

    // Add bandwidth variant bars
    if (variants.length > 0) {
      for (let index = 0; index < variants.length; index++) {
        const variant = variants[index];
        series.push({
          name: variant,
          type: 'bar',
          stack: 'bandwidth',
          yAxisIndex: 1,
          data: filledData.map((item) => variantMap.get(variant)?.get(item.date) || 0),
          itemStyle: {
            color: colorPalette[index % colorPalette.length],
          },
          emphasis: {
            focus: 'series' as const,
            itemStyle: {
              color: colorPalette[index % colorPalette.length],
            },
          },
        });
      }
    }

    return {
      ...baseOptions,
      grid: {
        ...baseOptions.grid,
        top: 50,
        bottom: 40,
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: {
          color: theme.neutralContent,
        },
        axisPointer: {
          type: 'cross',
          animation: false,
          label: {
            backgroundColor: theme.primary,
          },
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          if (!Array.isArray(p) || p.length === 0) return '';
          const date = p[0]?.axisValue || '';
          let content = `<strong>${date}</strong><br/>`;

          // Separate requests from variants
          const requestsParam = p.find((param: any) => param.seriesName === 'Requests');
          const variantParams = p.filter((param: any) => param.seriesName !== 'Requests');

          // Show requests
          if (requestsParam) {
            const value = leftFormatter ? leftFormatter(requestsParam.value) : requestsParam.value;
            content += `${requestsParam.marker} ${requestsParam.seriesName}: <strong>${value}</strong><br/>`;
          }

          // Sort variants by value and take top 6
          const topVariants = variantParams.sort((a: any, b: any) => b.value - a.value).slice(0, 6);

          let bandwidthTotal = 0;
          for (const param of topVariants) {
            bandwidthTotal += param.value;
            const value = rightFormatter ? rightFormatter(param.value) : param.value;
            content += `${param.marker} ${param.seriesName}: ${value}<br/>`;
          }

          // Add "others" if there are more than 6 variants
          if (variantParams.length > 6) {
            const othersTotal = variantParams
              .slice(6)
              .reduce((sum: number, param: any) => sum + param.value, 0);
            bandwidthTotal += othersTotal;
            if (othersTotal > 0) {
              const othersFormatted = rightFormatter ? rightFormatter(othersTotal) : othersTotal;
              content += `<span style="opacity: 0.6">● Others: ${othersFormatted}</span><br/>`;
            }
          }

          // Add total bandwidth
          if (bandwidthTotal > 0) {
            const totalFormatted = rightFormatter ? rightFormatter(bandwidthTotal) : bandwidthTotal;
            content += `<strong>Total Bandwidth: ${totalFormatted}</strong>`;
          }

          return content;
        },
      },
      legend: {
        data: ['Requests', ...variants],
        bottom: 0,
        textStyle: {
          color: theme.baseContent,
        },
        type: 'scroll',
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dates,
        axisLabel: {
          color: theme.baseContent,
        },
        axisPointer: {
          show: true,
          snap: true,
        },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Requests',
          position: 'left',
          axisLabel: {
            formatter: leftFormatter || ((value: number) => value.toString()),
            color: theme.baseContent,
          },
          splitLine: {
            lineStyle: {
              color: theme.base300,
            },
          },
          nameTextStyle: {
            color: theme.baseContent,
          },
          axisPointer: {
            show: true,
          },
        },
        {
          type: 'value',
          name: 'Bandwidth',
          position: 'right',
          axisLabel: {
            formatter: rightFormatter || ((value: number) => value.toString()),
            color: theme.baseContent,
          },
          splitLine: {
            show: false,
          },
          nameTextStyle: {
            color: theme.baseContent,
          },
          axisPointer: {
            show: true,
          },
        },
      ],
      series,
    };
  });
</script>

{#if loading}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else}
  <div
    class="rounded-lg"
    style="height: {height}"
    use:echartsAction={{ option: chartOption }}
  ></div>
{/if}
