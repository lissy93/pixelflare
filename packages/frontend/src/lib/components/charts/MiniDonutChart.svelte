<script lang="ts">
  /**
   * MiniDonutChart Component
   *
   * Compact donut chart for inline display in tables.
   * Shows distribution of variants with tooltip.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    total,
    size = 48,
  }: {
    data: Record<string, number>;
    total: number;
    size?: number;
  } = $props();

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    // Convert data to array and sort by value
    // Normalize variant names: empty string or "original" -> "Original"
    const chartData = Object.entries(data)
      .map(([name, value]) => ({
        name: !name || name === 'original' ? 'Original' : name,
        value,
        percentage: ((value / total) * 100).toFixed(1),
      }))
      .sort((a, b) => b.value - a.value);

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.base200,
        borderColor: theme.base300,
        textStyle: {
          color: theme.baseContent,
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          return `${p.name}: ${formatCompactNumber(p.value)} (${p.data.percentage}%)`;
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['60%', '100%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 2,
            borderColor: theme.base100,
            borderWidth: 1,
          },
          label: {
            show: false,
          },
          emphasis: {
            label: {
              show: false,
            },
            scale: true,
            scaleSize: 5,
          },
          data: chartData,
        },
      ],
    };
  });
</script>

<div
  class="inline-block"
  style="width: {size}px; height: {size}px;"
  use:echartsAction={{ option: chartOption }}
></div>
