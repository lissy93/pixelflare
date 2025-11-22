<script lang="ts">
	/**
	 * WorldMap Component
	 *
	 * Choropleth world map showing geographic distribution of requests.
	 */

	import { echartsAction } from '$lib/actions/echarts';
	import { getEChartsTheme } from '$lib/utils/echarts-theme';
	import { getCountryName } from '$lib/utils/chart-helpers';
	import type { EChartsOption } from 'echarts';

	const {
		data,
		loading = false,
		height = '500px',
		formatter,
	}: {
		data: Array<{ name: string; value: number }>;
		loading?: boolean;
		height?: string;
		formatter?: (value: number) => string;
	} = $props();

	// For now, we'll use a simplified visualization until proper map data is available
	let mapReady = $state(true);

	let chartOption = $derived.by((): EChartsOption => {
		const theme = getEChartsTheme();

		// Since we don't have map data, we'll display as a simple bar chart
		// showing geographic distribution
		const chartData = data.map((item) => ({
			name: getCountryName(item.name),
			value: item.value,
		}));

		return {
			backgroundColor: 'transparent',
			tooltip: {
				trigger: 'item',
				backgroundColor: theme.base200,
				borderColor: theme.base300,
				textStyle: {
					color: theme.baseContent,
				},
			},
			xAxis: {
				type: 'value',
				axisLabel: {
					formatter: formatter || ((value: number) => value.toString()),
					color: theme.baseContent,
				},
			},
			yAxis: {
				type: 'category',
				data: chartData.map((item) => item.name),
				axisLabel: {
					color: theme.baseContent,
				},
			},
			series: [
				{
					type: 'bar',
					data: chartData.map((item) => item.value),
					itemStyle: {
						color: theme.primary,
					},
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
		<p class="text-base-content/60">No geographic data available</p>
	</div>
{:else}
	<div class="rounded-lg" style="height: {height}" use:echartsAction={{ option: chartOption }}></div>
{/if}
