<script lang="ts">
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsTheme, getChartColorPalette } from '$lib/utils/echarts-theme';
  import { getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
  }: {
    data: Record<string, number>;
    loading?: boolean;
  } = $props();

  const topCountries = $derived.by(() => {
    const entries = Object.entries(data);
    const sorted = entries.sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, count]) => sum + count, 0);

    return sorted.map(([code, count]) => ({
      code,
      name: getCountryName(code),
      flag: getCountryFlag(code),
      count,
      percentage: total > 0 ? (count / total) * 100 : 0,
    }));
  });

  const chartParams = $derived.by(() => {
    const theme = getEChartsTheme();
    const colors = getChartColorPalette();

    return {
      option: {
        grid: {
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
        },
        xAxis: {
          type: 'value',
          show: false,
          max: 100,
        },
        yAxis: {
          type: 'category',
          show: false,
          data: ['Requests'],
        },
        series: topCountries.map((country, index) => ({
          type: 'bar',
          stack: 'total',
          name: country.name,
          data: [country.percentage],
          itemStyle: {
            color: colors[index % colors.length],
          },
          emphasis: {
            itemStyle: {
              color: colors[index % colors.length],
              opacity: 0.9,
            },
          },
        })),
        tooltip: {
          trigger: 'item',
          backgroundColor: theme.base200,
          borderColor: theme.base300,
          textStyle: { color: theme.baseContent },
          formatter: (params: unknown) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const p = params as any;
            const countryData = topCountries[p.seriesIndex];
            return `${countryData.flag} ${countryData.name}<br/>${formatCompactNumber(countryData.count)} requests (${countryData.percentage.toFixed(1)}%)`;
          },
        },
      } as EChartsOption,
    };
  });

  const title = $derived.by(() => t(m.stats_mini_topCountries));
  const noData = $derived.by(() => t(m.stats_empty_noData));
</script>

<div class="bg-base-200 rounded-lg p-3">
  <a href="/app/stats/countries">
    <div class="text-xs font-semibold text-base-content/70 mb-2">{title}</div>
  </a>

  {#if loading}
    <div class="h-6 skeleton rounded"></div>
  {:else if Object.keys(data).length === 0}
    <div class="flex items-center justify-center h-6 text-xs text-base-content/40">{noData}</div>
  {:else}
    <div use:echartsAction={chartParams} class="h-6 w-full"></div>
    <div class="flex flex-wrap gap-2 mt-2">
      {#each topCountries.slice(0, 10) as country, index}
        {@const colors = getChartColorPalette()}
        <div class="flex items-center gap-1 text-[10px]">
          <div
            class="w-2 h-2 rounded-sm"
            style="background-color: {colors[index % colors.length]}"
          ></div>
          <span title={country.name}>{country.flag}</span>
        </div>
      {/each}
      {#if topCountries.length > 10}
        <div class="flex items-center gap-1 text-[10px] text-base-content/50">
          <span>+{topCountries.length - 10}</span>
        </div>
      {/if}
    </div>
  {/if}
</div>
