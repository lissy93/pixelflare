<script lang="ts">
  /**
   * CountryTimelineChart Component
   *
   * Shows how top countries trend over time with stacked bar chart
   */

  import { onMount, onDestroy } from 'svelte';
  import { TrendingUp } from 'lucide-svelte';
  import type { CountryTimelineData } from '$lib/api/client';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import * as echarts from 'echarts/core';
  import { BarChart } from 'echarts/charts';
  import {
    GridComponent,
    TooltipComponent,
    LegendComponent,
    DataZoomComponent,
  } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';

  echarts.use([
    BarChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    DataZoomComponent,
    CanvasRenderer,
  ]);

  const {
    data,
    loading = false,
  }: {
    data: CountryTimelineData[];
    loading?: boolean;
  } = $props();

  let chartContainer = $state<HTMLDivElement>();
  let chart: echarts.ECharts | null = null;

  // Transform data for chart
  const chartData = $derived.by(() => {
    if (!data || data.length === 0) return { dates: [], series: [] };

    // Get unique dates and countries
    const datesSet = new Set(data.map((d) => d.date));
    const countriesSet = new Set(data.map((d) => d.country_code));

    const dates = Array.from(datesSet).sort();
    const countries = Array.from(countriesSet);

    // Create series data for each country
    const series = countries.map((countryCode) => {
      const dataMap = new Map(
        data.filter((d) => d.country_code === countryCode).map((d) => [d.date, d.requests])
      );

      return {
        name: `${getCountryFlag(countryCode)} ${getCountryName(countryCode)}`,
        countryCode,
        data: dates.map((date) => dataMap.get(date) || 0),
      };
    });

    return { dates, series };
  });

  function initChart() {
    if (!chartContainer || loading || !chartData || chartData.dates.length === 0) return;
    if (chart) return; // Already initialized

    chart = echarts.init(chartContainer);

    const option: echarts.EChartsCoreOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const p = params as Array<{
            axisValue: string;
            seriesName: string;
            value: number;
            marker: string;
          }>;
          if (!p || p.length === 0) return '';

          const date = new Date(p[0].axisValue);
          const formattedDate = `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
          const total = p.reduce((sum, item) => sum + item.value, 0);

          let tooltip = `<b>${formattedDate}</b><br/>Total: <b>${formatCompactNumber(total)}</b><br/><br/>`;
          p.forEach((item) => {
            if (item.value > 0) {
              tooltip += `${item.marker}${item.seriesName}: <b>${formatCompactNumber(item.value)}</b><br/>`;
            }
          });
          return tooltip;
        },
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        data: chartData.series.map((s) => s.name),
      },
      grid: {
        left: 60,
        right: 20,
        top: 20,
        bottom: 80,
      },
      xAxis: {
        type: 'category',
        data: chartData.dates,
        axisLabel: {
          formatter: (value: string) => {
            const date = new Date(value);
            return `${date.getMonth() + 1}/${date.getDate()}`;
          },
        },
      },
      yAxis: {
        type: 'value',
        name: 'Requests',
        axisLabel: {
          formatter: (value: number) => formatCompactNumber(value),
        },
      },
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100,
        },
      ],
      series: chartData.series.map((s) => ({
        name: s.name,
        type: 'bar',
        stack: 'total',
        data: s.data,
        emphasis: {
          focus: 'series',
        },
      })),
    };

    chart.setOption(option);

    // Handle theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = () => {
      if (chart) {
        chart.dispose();
        chart = null;
        initChart();
      }
    };
    mediaQuery.addEventListener('change', handleThemeChange);
  }

  function handleResize() {
    if (chart) {
      chart.resize();
    }
  }

  onMount(() => {
    window.addEventListener('resize', handleResize);
  });

  $effect(() => {
    if (!loading && chartData && chartData.dates.length > 0) {
      initChart();
    }
  });

  onDestroy(() => {
    if (chart) {
      chart.dispose();
    }
    window.removeEventListener('resize', handleResize);
  });
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body">
    <h2 class="card-title mb-4">
      <TrendingUp class="w-5 h-5" />
      Country Trends Over Time
    </h2>

    {#if loading}
      <div class="flex items-center justify-center" style="height: 350px;">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if !data || data.length === 0}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <TrendingUp class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No country timeline data available</p>
      </div>
    {:else}
      <div bind:this={chartContainer} style="width: 100%; height: 350px;"></div>
      <div class="text-xs text-base-content/60 mt-2 text-center">
        Showing top {chartData.series.length}
        {chartData.series.length === 1 ? 'country' : 'countries'}
        over {chartData.dates.length}
        {chartData.dates.length === 1 ? 'day' : 'days'}
      </div>
    {/if}
  </div>
</div>
