<script lang="ts">
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { formatDate } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
  }: {
    data: Array<{ date: string; count: number }>;
    loading?: boolean;
  } = $props();

  const chartParams = $derived.by(() => {
    const theme = getEChartsTheme();

    return {
      option: {
        grid: {
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
        },
        xAxis: {
          type: 'category',
          show: false,
          data: data.map((d) => d.date),
        },
        yAxis: {
          type: 'value',
          show: false,
        },
        series: [
          {
            type: 'line',
            data: data.map((d) => d.count),
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: theme.primary,
              width: 2,
            },
            areaStyle: {
              color: theme.primary,
              opacity: 0.2,
            },
            emphasis: {
              lineStyle: {
                color: theme.primary,
                width: 2,
              },
              areaStyle: {
                color: theme.primary,
                opacity: 0.25,
              },
            },
          },
        ],
        tooltip: {
          trigger: 'axis',
          backgroundColor: theme.base200,
          borderColor: theme.base300,
          textStyle: { color: theme.baseContent },
          formatter: (params: unknown) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const p = params as any;
            const date = p[0]?.axisValue ? formatDate(p[0].axisValue) : '';
            const value = p[0]?.value || 0;
            return `<div style="font-size:11px;opacity:0.7">${date}</div>${formatCompactNumber(value)} requests`;
          },
        },
      } as EChartsOption,
    };
  });

  const title = $derived.by(() => t(m.stats_mini_requests30days));
  const noData = $derived.by(() => t(m.stats_empty_noData));
</script>

<div class="bg-base-200 rounded-lg p-3">
  <a href="/app/stats/requests"
    ><div class="text-xs font-semibold text-base-content/70 mb-2">{title}</div></a
  >

  {#if loading}
    <div class="h-16 skeleton rounded"></div>
  {:else if data.length === 0}
    <div class="flex items-center justify-center h-16 text-xs text-base-content/40">{noData}</div>
  {:else}
    <div use:echartsAction={chartParams} class="h-12 w-full"></div>
  {/if}
</div>
