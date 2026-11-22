<script lang="ts">
  /**
   * FormatDistributionDonut Component
   *
   * Dual-ring donut chart of requests and bandwidth by format:
   * - Inner ring: Request distribution by format
   * - Outer ring: Bandwidth distribution by format
   */

  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatBytes } from '$lib/utils/format';
  import { getFormatLabel, getFormatColor } from '$lib/utils/format-helpers';
  import type { EChartsOption } from 'echarts';
  import type { FormatMetrics } from '$lib/utils/format-helpers';

  const {
    metrics,
    height = '320px',
    loading = false,
  }: {
    metrics: FormatMetrics[];
    height?: string;
    loading?: boolean;
  } = $props();

  const formatColors = $derived(
    Object.fromEntries(metrics.map((m) => [m.format, getFormatColor(m.format)]))
  );

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    const requestsData = metrics.map((m) => ({
      name: getFormatLabel(m.format),
      value: m.requests,
      itemStyle: { color: formatColors[m.format] },
    }));

    const bandwidthData = metrics.map((m) => ({
      name: getFormatLabel(m.format),
      value: m.bandwidth,
      itemStyle: { color: formatColors[m.format] },
    }));

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.base200,
        borderColor: theme.base300,
        textStyle: { color: theme.baseContent },
        formatter: (params: unknown) => {
          // Handle array or single params safely
          if (Array.isArray(params)) return '';
          const p = params as {
            name?: string;
            seriesName?: string;
            value?: number;
            percent?: number;
          };

          if (!p.name) return '';
          const format = metrics.find((m) => getFormatLabel(m.format) === p.name);
          if (!format) return '';

          if (p.seriesName === 'Requests') {
            return `${p.name}<br/>Requests: ${formatCompactNumber(p.value || 0)} (${p.percent?.toFixed(1) || 0}%)`;
          } else {
            return `${p.name}<br/>Bandwidth: ${formatBytes(p.value || 0)} (${p.percent?.toFixed(1) || 0}%)`;
          }
        },
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'center',
        textStyle: {
          color: theme.baseContent,
          fontSize: 12,
        },
        formatter: (name: string) => {
          const format = metrics.find((m) => getFormatLabel(m.format) === name);
          if (!format) return name;
          return `${name}`;
        },
      },
      series: [
        {
          name: 'Requests',
          type: 'pie',
          radius: ['40%', '60%'],
          center: ['65%', '50%'],
          data: requestsData,
          label: {
            show: true,
            position: 'outside',
            formatter: '{b}: {d}%',
            color: theme.baseContent,
            fontSize: 11,
          },
          labelLine: {
            show: true,
            lineStyle: {
              color: theme.base300,
            },
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.3)',
            },
          },
        },
        {
          name: 'Bandwidth',
          type: 'pie',
          radius: ['62%', '75%'],
          center: ['65%', '50%'],
          data: bandwidthData,
          label: {
            show: false,
          },
          labelLine: {
            show: false,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.3)',
            },
          },
        },
      ],
    };
  });
</script>

{#if loading}
  <div class="skeleton rounded-lg" style="height: {height}"></div>
{:else if metrics.length === 0}
  <div class="flex items-center justify-center text-base-content/50" style="height: {height}">
    <p class="text-sm">No format data available</p>
  </div>
{:else}
  <div use:echartsAction={{ option: chartOption }} style="height: {height}"></div>
  <div class="mt-4 flex justify-center gap-6 text-xs text-base-content/70">
    <span>Inner ring: Requests</span>
    <span class="text-base-content/50">|</span>
    <span>Outer ring: Bandwidth</span>
  </div>
{/if}
