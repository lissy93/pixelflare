<script lang="ts">
  /**
   * StackedBarChart Component
   *
   * Flexible stacked bar chart supporting multiple dimension types
   */

  import { onMount, onDestroy } from 'svelte';
  import { TrendingUp } from 'lucide-svelte';
  import { formatCompactNumber, getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import * as echarts from 'echarts/core';
  import { BarChart } from 'echarts/charts';
  import {
    GridComponent,
    TooltipComponent,
    LegendComponent,
    DataZoomComponent,
  } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';
  import { getEChartsTheme, getChartColorPalette } from '$lib/utils/echarts-theme';

  echarts.use([
    BarChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    DataZoomComponent,
    CanvasRenderer,
  ]);

  type DimensionType = 'totals' | 'variants' | 'formats' | 'countries' | 'referrers';
  type MetricType = 'bandwidth' | 'requests';

  interface VariantData {
    date: string;
    variant: string;
    bytes: number;
  }

  interface FormatData {
    date: string;
    format: string;
    bytes: number;
  }

  interface TimelineData {
    date: string;
    dimension: string;
    value: number;
  }

  interface SegmentedControlOption<T = DimensionType | MetricType> {
    value: T;
    label: string;
  }

  interface Props {
    dimensionType: DimensionType;
    variantData?: VariantData[] | FormatData[];
    timelineData?: TimelineData[];
    loading?: boolean;
    title?: string;
    metric?: MetricType;
    metricControl?: SegmentedControlOption<MetricType>[];
    selectedMetric?: MetricType;
    segmentedControl?: SegmentedControlOption<DimensionType>[];
    selectedDimension?: DimensionType;
  }

  /* eslint-disable prefer-const -- selectedDimension/selectedMetric are bindable and require let */
  let {
    dimensionType,
    variantData,
    timelineData,
    loading = false,
    title = 'Breakdown Over Time',
    metric = 'bandwidth',
    metricControl,
    selectedMetric = $bindable(),
    segmentedControl,
    selectedDimension = $bindable(),
  }: Props = $props();
  /* eslint-enable prefer-const */

  let chartContainer = $state<HTMLDivElement>();
  let chart: echarts.ECharts | null = null;

  // Transform data for chart based on dimension type
  const chartData = $derived.by(() => {
    if ((dimensionType === 'variants' || dimensionType === 'formats') && variantData) {
      // Get unique dates and dimensions (variants or formats)
      const datesSet = new Set(variantData.map((d) => d.date));
      const dimensionsSet = new Set(
        variantData.map((d) => ('variant' in d ? d.variant : d.format))
      );

      const dates = Array.from(datesSet).sort();
      const dimensions = Array.from(dimensionsSet);

      // Sort dimensions by total usage
      const dimensionTotals = new Map<string, number>();
      for (const item of variantData) {
        const dimensionValue = 'variant' in item ? item.variant : item.format;
        const current = dimensionTotals.get(dimensionValue) || 0;
        dimensionTotals.set(dimensionValue, current + item.bytes);
      }
      const sortedDimensions = dimensions.sort(
        (a, b) => (dimensionTotals.get(b) || 0) - (dimensionTotals.get(a) || 0)
      );

      // Create series data for each dimension
      const series = sortedDimensions.map((dimension) => {
        const dataMap = new Map(
          variantData
            .filter((d) => ('variant' in d ? d.variant : d.format) === dimension)
            .map((d) => [d.date, d.bytes])
        );

        return {
          name: dimension,
          data: dates.map((date) => dataMap.get(date) || 0),
        };
      });

      return { dates, series };
    } else if (timelineData) {
      // Get unique dates and dimensions
      const datesSet = new Set(timelineData.map((d) => d.date));
      const dimensionsSet = new Set(timelineData.map((d) => d.dimension));

      const dates = Array.from(datesSet).sort();
      const dimensions = Array.from(dimensionsSet);

      // Create series data for each dimension
      const series = dimensions.map((dimension) => {
        const dataMap = new Map(
          timelineData.filter((d) => d.dimension === dimension).map((d) => [d.date, d.value])
        );

        // Format name based on dimension type
        let displayName = dimension;
        if (dimensionType === 'countries') {
          displayName = `${getCountryFlag(dimension)} ${getCountryName(dimension)}`;
        }

        return {
          name: displayName,
          dimensionCode: dimension,
          data: dates.map((date) => dataMap.get(date) || 0),
        };
      });

      return { dates, series };
    }

    return { dates: [], series: [] };
  });

  function initChart() {
    if (!chartContainer || loading || !chartData || chartData.dates.length === 0) return;

    chart = echarts.init(chartContainer);
    const theme = getEChartsTheme();
    const colorPalette = getChartColorPalette();

    const formatter = metric === 'bandwidth' ? formatBytes : formatCompactNumber;

    const option: echarts.EChartsCoreOption = {
      animationDuration: 350,
      animationEasing: 'circularInOut',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: {
          color: theme.neutralContent,
        },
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

          let tooltip = `<b>${formattedDate}</b><br/>Total: <b>${formatter(total)}</b><br/><br/>`;
          p.forEach((item) => {
            if (item.value > 0) {
              tooltip += `${item.marker}${item.seriesName}: <b>${formatter(item.value)}</b><br/>`;
            }
          });
          return tooltip;
        },
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        data: chartData.series.map((s) => s.name),
        textStyle: {
          color: theme.baseContent,
        },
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
          color: theme.baseContent,
        },
      },
      yAxis: {
        type: 'value',
        name: metric === 'bandwidth' ? 'Bandwidth' : 'Requests',
        axisLabel: {
          formatter: (value: number) => formatter(value),
          color: theme.baseContent,
        },
        nameTextStyle: {
          color: theme.baseContent,
        },
        splitLine: {
          lineStyle: {
            color: theme.base300,
          },
        },
      },
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100,
        },
      ],
      series: chartData.series.map((s, index) => ({
        name: s.name,
        type: 'bar',
        stack: 'total',
        data: s.data,
        itemStyle: {
          color: colorPalette[index % colorPalette.length],
        },
        emphasis: {
          focus: 'series',
          itemStyle: {
            color: colorPalette[index % colorPalette.length],
          },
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
    // Dispose of existing chart when dimension type changes
    if (chart) {
      chart.dispose();
      chart = null;
    }

    // Re-initialize chart with new data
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
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title">
        <TrendingUp class="w-5 h-5" />
        {title}
      </h2>
      <div class="flex flex-col gap-2 sm:flex-row sm:gap-3">
        {#if metricControl && selectedMetric !== undefined}
          <SegmentedControl options={metricControl} bind:value={selectedMetric} />
        {/if}
        {#if segmentedControl && selectedDimension !== undefined}
          <SegmentedControl options={segmentedControl} bind:value={selectedDimension} />
        {/if}
      </div>
    </div>

    {#if loading}
      <div class="flex items-center justify-center" style="height: 350px;">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if !chartData || chartData.dates.length === 0}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <TrendingUp class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No {dimensionType} data available</p>
      </div>
    {:else}
      <div bind:this={chartContainer} style="width: 100%; height: 350px;"></div>
      <div class="text-xs text-base-content/60 mt-2 text-center">
        Showing {chartData.series.length}
        {dimensionType} over {chartData.dates.length}
        {chartData.dates.length === 1 ? 'day' : 'days'}
      </div>
    {/if}
  </div>
</div>
