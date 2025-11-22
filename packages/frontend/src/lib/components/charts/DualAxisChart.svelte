<script lang="ts">
	/**
	 * DualAxisChart Component
	 *
	 * Line chart with dual y-axes for comparing two metrics over time.
	 * Can toggle between line chart and stacked bar chart.
	 */

	import { echartsAction } from '$lib/actions/echarts';
	import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
	import { formatChartDate } from '$lib/utils/chart-helpers';
	import type { EChartsOption } from 'echarts';

	const {
		data,
		loading = false,
		height = '400px',
		mode = 'line',
		leftFormatter,
		rightFormatter,
	}: {
		data: Array<{ date: string; requests: number; bandwidth: number }>;
		loading?: boolean;
		height?: string;
		mode?: 'line' | 'bar';
		leftFormatter?: (value: number) => string;
		rightFormatter?: (value: number) => string;
	} = $props();

	let chartOption = $derived.by((): EChartsOption => {
		const baseOptions = getEChartsBaseOptions();
		const theme = getEChartsTheme();

		if (mode === 'bar') {
			return {
				...baseOptions,
				tooltip: {
					...baseOptions.tooltip,
					trigger: 'axis',
					axisPointer: {
						type: 'shadow',
					},
				},
				legend: {
					data: ['Requests', 'Bandwidth'],
					textStyle: {
						color: theme.baseContent,
					},
				},
				xAxis: {
					type: 'category',
					data: data.map((item) => formatChartDate(item.date)),
					axisLabel: {
						color: theme.baseContent,
					},
				},
				yAxis: {
					type: 'value',
					axisLabel: {
						formatter: leftFormatter || ((value: number) => value.toString()),
						color: theme.baseContent,
					},
					splitLine: {
						lineStyle: {
							color: theme.base300,
						},
					},
				},
				series: [
					{
						name: 'Requests',
						type: 'bar',
						stack: 'total',
						data: data.map((item) => item.requests),
						itemStyle: {
							color: theme.primary,
						},
					},
					{
						name: 'Bandwidth',
						type: 'bar',
						stack: 'total',
						data: data.map((item) => item.bandwidth),
						itemStyle: {
							color: theme.secondary,
						},
					},
				],
			};
		}

		// Line mode (dual-axis)
		return {
			...baseOptions,
			tooltip: {
				...baseOptions.tooltip,
				trigger: 'axis',
				axisPointer: {
					type: 'cross',
				},
			},
			legend: {
				data: ['Requests', 'Bandwidth'],
				textStyle: {
					color: theme.baseContent,
				},
			},
			xAxis: {
				type: 'category',
				boundaryGap: false,
				data: data.map((item) => formatChartDate(item.date)),
				axisLabel: {
					color: theme.baseContent,
				},
			},
			yAxis: [
				{
					type: 'value',
					name: 'Requests',
					position: 'left',
					axisLabel: {
						formatter: leftFormatter || ((value: number) => value.toString()),
						color: theme.baseContent,
					},
					splitLine: {
						lineStyle: {
							color: theme.base300,
						},
					},
					nameTextStyle: {
						color: theme.baseContent,
					},
				},
				{
					type: 'value',
					name: 'Bandwidth',
					position: 'right',
					axisLabel: {
						formatter: rightFormatter || ((value: number) => value.toString()),
						color: theme.baseContent,
					},
					splitLine: {
						show: false,
					},
					nameTextStyle: {
						color: theme.baseContent,
					},
				},
			],
			series: [
				{
					name: 'Requests',
					type: 'line',
					yAxisIndex: 0,
					data: data.map((item) => item.requests),
					smooth: true,
					lineStyle: {
						width: 2,
						color: theme.primary,
					},
					itemStyle: {
						color: theme.primary,
					},
					areaStyle: {
						color: {
							type: 'linear',
							x: 0,
							y: 0,
							x2: 0,
							y2: 1,
							colorStops: [
								{
									offset: 0,
									color: `${theme.primary}40`,
								},
								{
									offset: 1,
									color: `${theme.primary}10`,
								},
							],
						},
					},
				},
				{
					name: 'Bandwidth',
					type: 'line',
					yAxisIndex: 1,
					data: data.map((item) => item.bandwidth),
					smooth: true,
					lineStyle: {
						width: 2,
						color: theme.secondary,
					},
					itemStyle: {
						color: theme.secondary,
					},
					areaStyle: {
						color: {
							type: 'linear',
							x: 0,
							y: 0,
							x2: 0,
							y2: 1,
							colorStops: [
								{
									offset: 0,
									color: `${theme.secondary}40`,
								},
								{
									offset: 1,
									color: `${theme.secondary}10`,
								},
							],
						},
					},
				},
			],
		};
	});
</script>

{#if loading}
	<div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
		<span class="loading loading-spinner loading-lg text-primary"></span>
	</div>
{:else if data.length === 0}
	<div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
		<p class="text-base-content/60">No data available</p>
	</div>
{:else}
	<div class="rounded-lg" style="height: {height}" use:echartsAction={{ option: chartOption }}></div>
{/if}
