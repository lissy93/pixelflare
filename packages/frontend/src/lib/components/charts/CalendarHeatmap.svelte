<script lang="ts">
  /**
   * CalendarHeatmap Component
   *
   * GitHub-style contribution calendar showing daily metrics over time
   */

  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import * as echarts from 'echarts/core';
  import { HeatmapChart } from 'echarts/charts';
  import {
    GridComponent,
    TooltipComponent,
    VisualMapComponent,
    CalendarComponent,
  } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';
  import { getEChartsTheme, oklchToHex, getColorFromClass } from '$lib/utils/echarts-theme';

  echarts.use([
    HeatmapChart,
    GridComponent,
    TooltipComponent,
    VisualMapComponent,
    CalendarComponent,
    CanvasRenderer,
  ]);

  /**
   * Create color gradient from light to primary with opacity
   */
  function createColorGradient(primaryColor: string, steps: number = 5): string[] {
    const colors: string[] = [];

    // Start with very light (10% opacity of primary)
    // End with full primary color
    for (let i = 0; i < steps; i++) {
      const opacity = ((i + 1) / steps) * 0.9; // 0.18 to 0.9 opacity
      colors.push(
        `${primaryColor}${Math.round(opacity * 255)
          .toString(16)
          .padStart(2, '0')}`
      );
    }

    return colors;
  }

  const {
    data,
    loading = false,
    formatter,
    label,
    height = '200px',
  }: {
    data: Array<{ date: string; value: number }>;
    loading?: boolean;
    formatter?: (value: number) => string;
    label?: string;
    height?: string;
  } = $props();

  let chartContainer = $state<HTMLDivElement>();
  let chart: echarts.ECharts | null = null;

  // Calculate year range from data
  const yearRange = $derived.by(() => {
    if (!data || data.length === 0) {
      const now = new Date();
      return { start: now.getFullYear(), end: now.getFullYear() };
    }

    const dates = data.map((d) => new Date(d.date));
    const minYear = Math.min(...dates.map((d) => d.getFullYear()));
    const maxYear = Math.max(...dates.map((d) => d.getFullYear()));

    return { start: minYear, end: maxYear };
  });

  // Transform data to ECharts format [[date, value], ...]
  const chartData = $derived.by(() => {
    if (!data || data.length === 0) return [];
    return data.map((item) => [item.date, item.value]);
  });

  // Calculate max value for visual map
  const maxValue = $derived.by(() => {
    if (!data || data.length === 0) return 100;
    return Math.max(...data.map((d) => d.value));
  });

  function initChart() {
    if (!chartContainer || loading || !chartData || chartData.length === 0) return;

    // Initialize chart if not already created
    if (!chart) {
      chart = echarts.init(chartContainer);
    }

    const theme = getEChartsTheme();

    // Get base colors for the calendar
    const base100 = getColorFromClass('bg-base-100');
    const base300 = getColorFromClass('bg-base-300');
    const primaryHex = oklchToHex(theme.primary);
    const baseContentHex = oklchToHex(theme.baseContent);

    // Create color gradient for the heatmap
    const colorGradient = createColorGradient(primaryHex, 5);

    // Generate calendar configurations for each year
    const years = [];
    for (let year = yearRange.start; year <= yearRange.end; year++) {
      years.push(year);
    }

    const cellSize = years.length === 1 ? [20, 20] : years.length === 2 ? [15, 15] : [12, 12];
    const top = 40;
    const yearHeight = 180;

    const calendars = years.map((year, index) => ({
      top: top + index * yearHeight,
      range: year.toString(),
      cellSize,
      yearLabel: {
        show: true,
        color: baseContentHex,
      },
      dayLabel: {
        nameMap: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        firstDay: 0,
        color: baseContentHex,
      },
      monthLabel: {
        show: true,
        color: baseContentHex,
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: base300,
          width: 0.5,
          type: 'solid',
        },
      },
      itemStyle: {
        color: base100,
        borderWidth: 0.5,
        borderColor: base300,
        borderRadius: 2,
      },
    }));

    const series = years.map((year, index) => ({
      type: 'heatmap',
      coordinateSystem: 'calendar',
      calendarIndex: index,
      data: chartData,
      emphasis: {
        itemStyle: {
          borderWidth: 3,
          borderColor: theme.primary,
        },
      },
    }));

    const option: echarts.EChartsCoreOption = {
      tooltip: {
        position: 'top',
        formatter: (params: unknown) => {
          const p = params as { value: [string, number] };
          const date = new Date(p.value[0]);
          const formattedDate = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          const value = formatter ? formatter(p.value[1]) : p.value[1].toLocaleString();
          const labelText = label ? ` ${label}` : '';
          return `<strong>${formattedDate}</strong><br/>${value}${labelText}`;
        },
        backgroundColor: oklchToHex(theme.neutral),
        borderColor: oklchToHex(theme.neutral),
        textStyle: {
          color: oklchToHex(theme.neutralContent),
        },
      },
      visualMap: {
        min: 0,
        max: maxValue,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        top: 0,
        inRange: {
          color: colorGradient,
        },
        textStyle: {
          color: baseContentHex,
        },
        itemWidth: 15,
        itemHeight: 15,
      },
      calendar: calendars,
      series,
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
    if (!loading && chartData && chartData.length > 0) {
      initChart();
    }
  });

  onDestroy(() => {
    if (chart) {
      chart.dispose();
    }
    if (browser) {
      window.removeEventListener('resize', handleResize);
    }
  });
</script>

{#if loading}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else if !data || data.length === 0}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <p class="text-sm text-base-content/60">No data available</p>
  </div>
{:else}
  <div bind:this={chartContainer} style="width: 100%; height: {height}" class="rounded-lg"></div>
{/if}
