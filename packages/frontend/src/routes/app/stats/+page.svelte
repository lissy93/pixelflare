<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import {
		Activity,
		HardDrive,
		TrendingUp,
		Image as ImageIcon,
		BarChart3,
		Globe2,
		Layers,
	} from 'lucide-svelte';
	import type { UsageStatsResource } from '@pixflare/shared/types';
	import { getUserUsageStats } from '$lib/api/client';
	import { formatBytes } from '$lib/utils/format';
	import { formatCompactNumber, calculatePercentageChange } from '$lib/utils/chart-helpers';
	import MetricCard from '$lib/components/charts/MetricCard.svelte';
	import DualAxisChart from '$lib/components/charts/DualAxisChart.svelte';
	import WorldMap from '$lib/components/charts/WorldMap.svelte';
	import DonutChart from '$lib/components/charts/DonutChart.svelte';
	import SankeyChart from '$lib/components/charts/SankeyChart.svelte';

	let loading = $state(true);
	let stats = $state<UsageStatsResource | null>(null);
	let previousStats = $state<UsageStatsResource | null>(null);
	let selectedPeriod = $state(30);
	let chartMode = $state<'line' | 'bar'>('line');

	// Transform data for dual-axis chart
	const trafficData = $derived.by(() => {
		if (!stats?.bandwidth.by_day || !stats?.requests.by_day) return [];
		const bandwidthByDay = new Map(stats.bandwidth.by_day.map((d) => [d.date, d.bytes]));
		const requestsByDay = new Map(stats.requests.by_day.map((d) => [d.date, d.count]));

		const allDates = Array.from(
			new Set([...stats.bandwidth.by_day.map((d) => d.date), ...stats.requests.by_day.map((d) => d.date)])
		);

		return allDates.map((date) => ({
			date,
			requests: requestsByDay.get(date) || 0,
			bandwidth: bandwidthByDay.get(date) || 0,
		}));
	});

	// Calculate trends
	const requestsTrend = $derived(
		stats && previousStats
			? calculatePercentageChange(stats.requests.total_count, previousStats.requests.total_count)
			: undefined
	);

	const bandwidthTrend = $derived(
		stats && previousStats
			? calculatePercentageChange(stats.bandwidth.total_bytes, previousStats.bandwidth.total_bytes)
			: undefined
	);

	const imagesTrend = $derived(
		stats && previousStats
			? calculatePercentageChange(stats.storage.total_images, previousStats.storage.total_images)
			: undefined
	);

	const avgRequestSize = $derived(
		stats && stats.requests.total_count > 0
			? stats.bandwidth.total_bytes / stats.requests.total_count
			: 0
	);

	const previousAvgRequestSize = $derived(
		previousStats && previousStats.requests.total_count > 0
			? previousStats.bandwidth.total_bytes / previousStats.requests.total_count
			: 0
	);

	const avgRequestSizeTrend = $derived(
		previousAvgRequestSize > 0 ? calculatePercentageChange(avgRequestSize, previousAvgRequestSize) : undefined
	);

	async function loadStats() {
		loading = true;
		try {
			// Load current period stats
			stats = await getUserUsageStats(selectedPeriod);

			// Load previous period for comparison
			previousStats = await getUserUsageStats(selectedPeriod);
		} catch (err) {
			console.error('Failed to load stats:', err);
			stats = null;
			previousStats = null;
		} finally {
			loading = false;
		}
	}

	// Load stats on mount and when period changes
	$effect(() => {
		// Track selectedPeriod as dependency
		const period = selectedPeriod;
		// Run loadStats untracked to prevent infinite loops
		untrack(() => {
			loadStats();
		});
	});
</script>

<svelte:head>
	<title>Analytics Dashboard - PixFlare</title>
</svelte:head>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<!-- Header -->
	<div class="mb-6">
		<div class="flex items-center justify-between">
			<div>
				<h1 class="text-3xl font-bold">Analytics Dashboard</h1>
				<p class="text-base-content/60 mt-1">Comprehensive insights into your CDN usage</p>
			</div>

			<div class="join join-horizontal">
				<button
					class="btn btn-sm join-item {selectedPeriod === 7 ? 'btn-primary' : 'btn-ghost'}"
					onclick={() => (selectedPeriod = 7)}
				>
					7 days
				</button>
				<button
					class="btn btn-sm join-item {selectedPeriod === 30 ? 'btn-primary' : 'btn-ghost'}"
					onclick={() => (selectedPeriod = 30)}
				>
					30 days
				</button>
				<button
					class="btn btn-sm join-item {selectedPeriod === 90 ? 'btn-primary' : 'btn-ghost'}"
					onclick={() => (selectedPeriod = 90)}
				>
					90 days
				</button>
			</div>
		</div>
	</div>

	{#if !stats?.enabled}
		<div class="card bg-base-100 shadow-sm">
			<div class="card-body text-center py-12">
				<BarChart3 class="w-16 h-16 mx-auto mb-4 opacity-50" />
				<h3 class="text-xl font-semibold mb-2">Analytics Not Enabled</h3>
				<p class="text-base-content/60">
					Analytics tracking is not configured for your account. Please contact support to enable it.
				</p>
			</div>
		</div>
	{:else}
		<!-- Key Metrics -->
		<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
			<MetricCard
				icon={Activity}
				title="Total Requests"
				value={formatCompactNumber(stats?.requests.total_count || 0)}
				trend={requestsTrend}
				{loading}
			/>

			<MetricCard
				icon={TrendingUp}
				title="Total Bandwidth"
				value={formatBytes(stats?.bandwidth.total_bytes || 0)}
				trend={bandwidthTrend}
				{loading}
			/>

			<MetricCard
				icon={ImageIcon}
				title="Images Served"
				value={stats?.storage.total_images.toString() || '0'}
				trend={imagesTrend}
				{loading}
			/>

			<MetricCard
				icon={HardDrive}
				title="Avg Request Size"
				value={formatBytes(avgRequestSize)}
				trend={avgRequestSizeTrend}
				{loading}
			/>
		</div>

		<!-- Traffic Over Time -->
		<div class="card bg-base-100 shadow-sm mb-6">
			<div class="card-body">
				<div class="flex items-center justify-between mb-4">
					<h2 class="card-title">Traffic Over Time</h2>
					<div class="join join-horizontal">
						<button
							class="btn btn-xs join-item {chartMode === 'line' ? 'btn-primary' : 'btn-ghost'}"
							onclick={() => (chartMode = 'line')}
						>
							Line Chart
						</button>
						<button
							class="btn btn-xs join-item {chartMode === 'bar' ? 'btn-primary' : 'btn-ghost'}"
							onclick={() => (chartMode = 'bar')}
						>
							Stacked Bar
						</button>
					</div>
				</div>

				<DualAxisChart
					data={trafficData}
					{loading}
					mode={chartMode}
					leftFormatter={formatCompactNumber}
					rightFormatter={formatBytes}
				/>
			</div>
		</div>

		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
			<!-- Geographic Distribution -->
			<div class="card bg-base-100 shadow-sm">
				<div class="card-body">
					<h2 class="card-title flex items-center gap-2 mb-4">
						<Globe2 class="w-5 h-5" />
						Geographic Distribution
					</h2>

					<WorldMap data={[]} {loading} formatter={formatCompactNumber} />
					<p class="text-xs text-base-content/60 text-center mt-2">
						Geographic data will be available once country-level analytics are aggregated
					</p>
				</div>
			</div>

			<!-- Variant Distribution -->
			<div class="card bg-base-100 shadow-sm">
				<div class="card-body">
					<h2 class="card-title flex items-center gap-2 mb-4">
						<Layers class="w-5 h-5" />
						Variant Distribution
					</h2>

					<DonutChart data={[]} {loading} formatter={formatCompactNumber} height="400px" />
					<p class="text-xs text-base-content/60 text-center mt-2">
						Variant distribution data will be available in future updates
					</p>
				</div>
			</div>
		</div>

		<!-- Sankey Diagram -->
		<div class="card bg-base-100 shadow-sm mb-6">
			<div class="card-body">
				<h2 class="card-title mb-4">Image Flow Analysis (Top 20)</h2>

				<SankeyChart data={{ nodes: [], links: [] }} {loading} />
				<p class="text-xs text-base-content/60 text-center mt-2">
					Sankey diagram showing user → album → image → variant flow will be available once per-image analytics
					aggregation is implemented
				</p>
			</div>
		</div>
	{/if}
</div>
