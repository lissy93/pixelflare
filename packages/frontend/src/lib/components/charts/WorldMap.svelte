<script lang="ts">
  /**
   * WorldMap Component
   *
   * Choropleth world map showing geographic distribution of requests.
   */

  import { onMount } from 'svelte';
  import * as echarts from 'echarts';
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsTheme } from '$lib/utils/echarts-theme';
  import { getCountryName } from '$lib/utils/chart-helpers';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import type { ECElementEvent, EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
    height = '400px',
    formatter,
    label = 'requests',
    onSelect,
  }: {
    data: Array<{ name: string; value: number }>;
    loading?: boolean;
    height?: string;
    formatter?: (value: number) => string;
    label?: string;
    onSelect?: (countryCode: string) => void;
  } = $props();

  // Only countries with traffic carry a code, so clicks on empty ones do nothing
  function handleClick(event: ECElementEvent) {
    const code = (event.data as { code?: string } | undefined)?.code;
    if (code) onSelect?.(code);
  }

  let mapReady = $state(false);

  // Load world map GeoJSON
  onMount(async () => {
    try {
      const response = await fetch('https://unpkg.com/echarts@3.6.2/map/json/world.json');
      const worldAtlas = await response.json();
      echarts.registerMap('world', worldAtlas);
      mapReady = true;
    } catch (error) {
      handleWarn(error, { operation: 'load world map', component: 'WorldMap' });
      mapReady = true; // Show fallback
    }
  });

  const chartOption = $derived.by((): EChartsOption => {
    const theme = getEChartsTheme();

    // Map country codes to full names with values
    const chartData = data.map((item) => ({
      name: getCountryName(item.name),
      value: item.value,
      code: item.name,
    }));

    // Find min and max for color scale
    const values = chartData.map((d) => d.value);
    const minValue = Math.min(...values, 0);
    const maxValue = Math.max(...values, 1);

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: {
          color: theme.neutralContent,
        },
        formatter: (params: unknown) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = params as any;
          if (p.data && p.data.value !== undefined) {
            const value = formatter ? formatter(p.data.value) : p.data.value;
            return `<strong>${p.name}</strong><br/>${value}${label ? ` ${label}` : ''}`;
          }
          // Country with no data
          return `<strong>${p.name}</strong><br/>No data`;
        },
      },
      visualMap: {
        min: minValue,
        max: maxValue,
        text: ['High', 'Low'],
        realtime: false,
        calculable: true,
        inRange: {
          color: [
            theme.indigo100,
            theme.indigo200,
            theme.indigo300,
            theme.indigo400,
            theme.indigo500,
            theme.indigo600,
            theme.indigo700,
            theme.indigo800,
            theme.indigo900,
          ],
        },
        textStyle: {
          color: theme.baseContent,
        },
      },
      series: [
        {
          name: 'Requests',
          type: 'map',
          map: 'world',
          // roam: true,
          emphasis: {
            label: {
              show: true,
            },
            itemStyle: {
              areaColor: theme.primary,
            },
          },
          itemStyle: {
            areaColor: theme.indigoTransparent,
            borderColor: theme.base100,
          },
          data: chartData,
        },
      ],
    };
  });
</script>

{#if loading || !mapReady}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>
{:else if data.length === 0}
  <div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
    <p class="text-base-content/60">{t(m.charts_no_geographic_data)}</p>
  </div>
{:else}
  <div
    class="rounded-lg"
    style="height: {height}"
    use:echartsAction={{ option: chartOption, onClick: onSelect ? handleClick : undefined }}
  ></div>
{/if}
