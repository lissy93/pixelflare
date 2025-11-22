<script lang="ts">
	/**
	 * SankeyChart Component
	 *
	 * Sankey diagram showing flow from user → album → image → variant.
	 */

	import { echartsAction } from '$lib/actions/echarts';
	import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
	import type { EChartsOption } from 'echarts';

	const {
		data,
		loading = false,
		height = '600px',
	}: {
		data: {
			nodes: Array<{ name: string }>;
			links: Array<{ source: string; target: string; value: number }>;
		};
		loading?: boolean;
		height?: string;
	} = $props();

	let chartOption = $derived.by((): EChartsOption => {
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
					data: data.nodes,
					links: data.links,
				},
			],
		};
	});
</script>

{#if loading}
	<div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
		<span class="loading loading-spinner loading-lg text-primary"></span>
	</div>
{:else if !data.nodes || data.nodes.length === 0}
	<div class="flex items-center justify-center rounded-lg bg-base-200" style="height: {height}">
		<p class="text-base-content/60">No flow data available</p>
	</div>
{:else}
	<div class="rounded-lg" style="height: {height}" use:echartsAction={{ option: chartOption }}></div>
{/if}
