<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as echarts from 'echarts/core';
  import type { ComposeOption } from 'echarts/core';
  import { LineChart } from 'echarts/charts';
  import { t, m } from '$lib/utils/language';
  import type { LineSeriesOption } from 'echarts/charts';
  import {
    TitleComponent,
    TooltipComponent,
    GridComponent,
    LegendComponent,
  } from 'echarts/components';
  import type {
    TitleComponentOption,
    TooltipComponentOption,
    GridComponentOption,
  } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';

  type ECOption = ComposeOption<
    LineSeriesOption | TitleComponentOption | TooltipComponentOption | GridComponentOption
  >;

  // Register required ECharts components (tree-shakeable)
  echarts.use([
    TitleComponent,
    TooltipComponent,
    GridComponent,
    LegendComponent,
    LineChart,
    CanvasRenderer,
  ]);

  const {
    data,
    metric,
    loading = false,
  }: {
    data: Array<{ date: string; value: number }>;
    metric: 'bandwidth' | 'requests';
    loading?: boolean;
  } = $props();

  let chartContainer = $state<HTMLDivElement>();
  let chart = $state<echarts.ECharts | null>(null);

  // Format bytes to human-readable
  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  }

  // Format number with commas
  function formatNumber(num: number): string {
    return num.toLocaleString();
  }

  // Format value based on metric type
  function formatValue(value: number): string {
    return metric === 'bandwidth' ? formatBytes(value) : formatNumber(value);
  }

  // Initialize and update chart
  function updateChart() {
    if (!chartContainer || loading || data.length === 0) return;

    // Initialize chart if not exists
    if (!chart) {
      chart = echarts.init(chartContainer, null, {
        renderer: 'canvas',
        useDirtyRect: false,
      });
    }

    // Prepare data
    const dates = data.map((d) => d.date);
    const values = data.map((d) => d.value);

    // Chart options
    const option: ECOption = {
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLine: {
          lineStyle: {
            color: 'rgba(128, 128, 128, 0.3)',
          },
        },
        axisLabel: {
          color: 'rgba(128, 128, 128, 0.8)',
          fontSize: 11,
          formatter: (value: string) => {
            // Format date as MM/DD
            const date = new Date(value);
            return `${date.getMonth() + 1}/${date.getDate()}`;
          },
        },
        splitLine: {
          show: false,
        },
      },
      yAxis: {
        type: 'value',
        axisLine: {
          show: false,
        },
        axisLabel: {
          color: 'rgba(128, 128, 128, 0.8)',
          fontSize: 11,
          formatter: (value: number) => formatValue(value),
        },
        splitLine: {
          lineStyle: {
            color: 'rgba(128, 128, 128, 0.1)',
          },
        },
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        borderColor: 'transparent',
        textStyle: {
          color: '#fff',
          fontSize: 12,
        },
        formatter: (params: unknown) => {
          const paramArray = params as Array<{ name: string; value: number }>;
          const param = paramArray[0];
          const date = new Date(param.name);
          const dateStr = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          return `${dateStr}<br/>${formatValue(param.value)}`;
        },
      },
      series: [
        {
          type: 'line',
          data: values,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            width: 2,
            color: metric === 'bandwidth' ? '#8b5cf6' : '#3b82f6',
          },
          itemStyle: {
            color: metric === 'bandwidth' ? '#8b5cf6' : '#3b82f6',
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              {
                offset: 0,
                color:
                  metric === 'bandwidth' ? 'rgba(139, 92, 246, 0.3)' : 'rgba(59, 130, 246, 0.3)',
              },
              {
                offset: 1,
                color:
                  metric === 'bandwidth' ? 'rgba(139, 92, 246, 0.05)' : 'rgba(59, 130, 246, 0.05)',
              },
            ]),
          },
        },
      ],
    };

    chart.setOption(option);
  }

  // Handle window resize
  function handleResize() {
    chart?.resize();
  }

  onMount(() => {
    // Add resize listener
    window.addEventListener('resize', handleResize);

    // Update chart when ready
    updateChart();
  });

  // Update chart when data or metric changes
  $effect(() => {
    if (data && metric && !loading) {
      updateChart();
    }
  });

  onDestroy(() => {
    window.removeEventListener('resize', handleResize);
    chart?.dispose();
    chart = null;
  });
</script>

{#if loading}
  <div class="flex items-center justify-center h-64">
    <span class="loading loading-spinner loading-lg"></span>
  </div>
{:else if data.length === 0}
  <div class="flex items-center justify-center h-64 text-base-content/50">
    <span>{t(m.charts_no_data)}</span>
  </div>
{:else}
  <div bind:this={chartContainer} class="w-full h-64"></div>
{/if}
