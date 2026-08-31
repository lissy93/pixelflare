<script lang="ts">
  /**
   * StorageGrowthChart Component
   *
   * Dual-axis area chart showing library growth over time:
   * Left axis: total image count | Right axis: total storage bytes
   */

  import { HardDrive } from '@lucide/svelte';
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatChartDate, formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
  }: {
    data: Array<{ date: string; images: number; bytes: number }>;
    loading?: boolean;
  } = $props();

  // Filter out leading zero-value entries so the chart starts at first meaningful data point
  const filteredData = $derived(
    data.filter((d, i) => i === data.length - 1 || d.images > 0 || d.bytes > 0)
  );

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    const dates = filteredData.map((d) => formatChartDate(d.date));
    const imageCounts = filteredData.map((d) => d.images);
    const byteValues = filteredData.map((d) => d.bytes);

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: { color: theme.neutralContent },
        formatter: (params: unknown) => {
          const p = params as Array<{
            axisValue: string;
            value: number;
            seriesName: string;
            marker: string;
          }>;
          if (!p || p.length === 0) return '';
          let html = `<b>${p[0].axisValue}</b><br/>`;
          for (const item of p) {
            const formatted =
              item.seriesName === 'Images'
                ? formatCompactNumber(item.value)
                : formatBytes(item.value);
            html += `${item.marker}${item.seriesName}: <b>${formatted}</b><br/>`;
          }
          return html;
        },
      },
      legend: {
        bottom: 0,
        data: ['Images', 'Storage'],
        textStyle: { color: theme.baseContent },
      },
      grid: { left: 70, right: 70, top: 20, bottom: 50 },
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: { color: theme.baseContent },
        axisLine: { lineStyle: { color: theme.base300 } },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Images',
          position: 'left',
          axisLabel: {
            formatter: (v: number) => formatCompactNumber(v),
            color: theme.baseContent,
          },
          nameTextStyle: { color: theme.baseContent },
          splitLine: { lineStyle: { color: theme.base300 } },
        },
        {
          type: 'value',
          name: 'Storage',
          position: 'right',
          axisLabel: {
            formatter: (v: number) => formatBytes(v),
            color: theme.baseContent,
          },
          nameTextStyle: { color: theme.baseContent },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Images',
          type: 'line',
          yAxisIndex: 0,
          data: imageCounts,
          smooth: true,
          symbol: 'none',
          areaStyle: { opacity: 0.15 },
          lineStyle: { color: theme.primary, width: 2 },
          itemStyle: { color: theme.primary },
        },
        {
          name: 'Storage',
          type: 'line',
          yAxisIndex: 1,
          data: byteValues,
          smooth: true,
          symbol: 'none',
          areaStyle: { opacity: 0.15 },
          lineStyle: { color: theme.secondary, width: 2 },
          itemStyle: { color: theme.secondary },
        },
      ],
    };
  });
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title mb-4">
      <HardDrive class="w-5 h-5" />
      Storage Growth
    </h2>

    {#if loading}
      <div class="flex items-center justify-center" style="height: 300px;">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if filteredData.length < 2}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <HardDrive class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No storage history recorded yet</p>
      </div>
    {:else}
      <div use:echartsAction={{ option: chartOption }} style="width: 100%; height: 300px;"></div>
    {/if}
  </div>
</div>
