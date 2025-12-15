<script lang="ts">
  /**
   * SankeyChart Component
   *
   * Sankey diagram showing flow from user → album → image → variant.
   */

  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { t, m } from '$lib/utils/language';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
    height = '600px',
    imageMetadata = {},
  }: {
    data: {
      nodes: Array<{ name: string }>;
      links: Array<{ source: string; target: string; value: number }>;
    };
    loading?: boolean;
    height?: string;
    imageMetadata?: Record<string, { imageId: string; owner: string; album: string }>;
  } = $props();

  // Truncate long image names
  function truncateName(name: string, maxLength: number = 30): string {
    if (name.length <= maxLength) return name;
    return name.substring(0, maxLength - 3) + '...';
  }

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'item',
        triggerOn: 'mousemove',
        backgroundColor: theme.base200,
        borderColor: theme.base300,
        textStyle: {
          color: theme.baseContent,
        },
      },
      series: [
        {
          type: 'sankey',
          emphasis: {
            focus: 'adjacency',
          },
          lineStyle: {
            color: 'gradient',
            curveness: 0.5,
          },
          itemStyle: {
            borderWidth: 1,
            borderColor: theme.base300,
          },
          label: {
            color: theme.baseContent,
            formatter: (params: unknown) => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              return truncateName((params as any).name);
            },
          },
          data: data.nodes,
          links: data.links,
        },
      ],
    };
  });

  let chartDiv = $state<HTMLDivElement>();

  // Setup click handler after chart is initialized
  $effect(() => {
    if (!chartDiv) return;

    // Wait a bit for the chart to initialize
    setTimeout(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const chart = (window as any).echarts?.getInstanceByDom(chartDiv);
      if (chart) {
        chart.off('click'); // Remove previous handlers
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        chart.on('click', (params: any) => {
          if (params.dataType === 'node') {
            const nodeName = params.name;
            const metadata = imageMetadata[nodeName];

            if (metadata) {
              // Navigate to image page
              window.location.href = `/app/images/${metadata.imageId}`;
            }
          }
        });
      }
    }, 100);
  });
</script>

{#if loading}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else if !data.nodes || data.nodes.length === 0}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <p class="text-base-content/60">{t(m.charts_no_flow_data)}</p>
  </div>
{:else}
  <div
    bind:this={chartDiv}
    class="rounded-lg"
    style="height: {height}"
    use:echartsAction={{ option: chartOption }}
  ></div>
{/if}
