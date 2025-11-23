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
		Map as MapIcon,
    ChartSpline,
    Globe,
    ChartNetwork,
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
	import TopImagesTable from '$lib/components/charts/TopImagesTable.svelte';

	let loading = $state(true);
	let stats = $state<UsageStatsResource | null>(null);
	let previousStats = $state<UsageStatsResource | null>(null);
	let selectedPeriod = $state(30);
	let topImagesCount = $state(25);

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

	// Transform image flow data into Sankey diagram format
	const sankeyData = $derived.by(() => {
		if (!stats?.image_flow || stats.image_flow.length === 0) {
			return { nodes: [], links: [], metadata: {} };
		}

		const nodes = new Set<string>();
		const links: Array<{ source: string; target: string; value: number }> = [];
		const metadata: Record<string, { imageId: string; owner: string; album: string }> = {};

		// Get top N images by total requests
		const imageRequestTotals = new Map<string, number>();
		const imageIdMap = new Map<string, { imageId: string; owner: string; album: string }>();

		for (const row of stats.image_flow) {
			const imageKey = row.filename;
			imageRequestTotals.set(imageKey, (imageRequestTotals.get(imageKey) || 0) + row.requests);
			imageIdMap.set(imageKey, {
				imageId: row.image_id,
				owner: row.owner,
				album: row.album_slug,
			});
		}

		const topImages = Array.from(imageRequestTotals.entries())
			.sort((a, b) => b[1] - a[1])
			.slice(0, topImagesCount)
			.map(([key]) => key);

		const topImageSet = new Set(topImages);

		// Build flows: owner -> album -> image -> variant
		const ownerNode = stats.image_flow[0]?.owner || 'User';
		nodes.add(ownerNode);

		const albumTotals = new Map<string, number>();
		const imageTotals = new Map<string, number>();

		for (const row of stats.image_flow) {
			const imageNode = row.filename;
			if (!topImageSet.has(imageNode)) continue;

			const albumNode = row.album_slug;
			const variantNode = row.variant || 'original';

			nodes.add(albumNode);
			nodes.add(imageNode);
			nodes.add(variantNode);

			// Store metadata for clickable images
			if (!metadata[imageNode]) {
				metadata[imageNode] = imageIdMap.get(imageNode)!;
			}

			// Owner -> Album
			const ownerToAlbum = `${ownerNode}→${albumNode}`;
			albumTotals.set(ownerToAlbum, (albumTotals.get(ownerToAlbum) || 0) + row.requests);

			// Album -> Image
			const albumToImage = `${albumNode}→${imageNode}`;
			imageTotals.set(albumToImage, (imageTotals.get(albumToImage) || 0) + row.requests);

			// Image -> Variant (direct from data)
			links.push({
				source: imageNode,
				target: variantNode,
				value: row.requests,
			});
		}

		// Add aggregated links
		for (const [key, value] of albumTotals) {
			const [source, target] = key.split('→');
			links.push({ source, target, value });
		}

		for (const [key, value] of imageTotals) {
			const [source, target] = key.split('→');
			links.push({ source, target, value });
		}

		return {
			nodes: Array.from(nodes).map((name) => ({ name })),
			links,
			metadata,
		};
	});

	// Transform image flow data for the table
	const tableData = $derived.by(() => {
		if (!stats?.image_flow || stats.image_flow.length === 0) return [];

		// Group by image
		const imageMap = new Map<
			string,
			{
				imageId: string;
				owner: string;
				album: string;
				filename: string;
				tags: string[];
				totalRequests: number;
				totalBandwidth: number;
				variantBreakdown: Record<string, number>;
				countryBreakdown: Record<string, number>;
			}
		>();

		for (const row of stats.image_flow) {
			const existing = imageMap.get(row.image_id);
			const variant = row.variant || 'original';

			if (existing) {
				existing.totalRequests += row.requests;
				existing.variantBreakdown[variant] =
					(existing.variantBreakdown[variant] || 0) + row.requests;
			} else {
				imageMap.set(row.image_id, {
					imageId: row.image_id,
					owner: row.owner,
					album: row.album_slug,
					filename: row.filename,
					tags: [], // Will be fetched by TopImagesTable
					totalRequests: row.requests,
					totalBandwidth: 0, // Will be fetched by TopImagesTable
					variantBreakdown: { [variant]: row.requests },
					countryBreakdown: {}, // Will be fetched by TopImagesTable
				});
			}
		}

		// Convert to array and sort by totalRequests
		return Array.from(imageMap.values())
			.sort((a, b) => b.totalRequests - a.totalRequests)
			.map((row) => ({
				...row,
				requestsByDay: [] as Array<{ date: string; value: number }>, // We don't have this data yet - would need separate query
			}));
	});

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
					class="btn btn-sm join-item {selectedPeriod === 7 ? 'btn-primary' : ''}"
					onclick={() => (selectedPeriod = 7)}
				>
					7 days
				</button>
				<button
					class="btn btn-sm join-item {selectedPeriod === 30 ? 'btn-primary' : ''}"
					onclick={() => (selectedPeriod = 30)}
				>
					30 days
				</button>
				<button
					class="btn btn-sm join-item {selectedPeriod === 90 ? 'btn-primary' : ''}"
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

		<div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
			<!-- Traffic Over Time -->
			<div class="card bg-base-200 shadow-sm">
				<div class="card-body">
					<h2 class="card-title mb-4">
						<ChartSpline class="w-5 h-5" />
						Requests and Bandwidth Usage
					</h2>

					<DualAxisChart
						data={trafficData}
						{loading}
						leftFormatter={formatCompactNumber}
						rightFormatter={formatBytes}
						variantData={stats?.bandwidth.by_variant_by_day}
					/>
				</div>
			</div>


			<!-- Geographic Distribution -->
			<div class="card bg-base-200 shadow-sm">
				<div class="card-body">
					<h2 class="card-title flex items-center gap-2 mb-4">
						<MapIcon class="w-5 h-5" />
						Requests by Country
					</h2>

					<WorldMap
						data={Object.entries(stats?.requests.by_country || {}).map(([name, value]) => ({
							name,
							value
						}))}
						{loading}
						formatter={formatCompactNumber}
					/>
				</div>
			</div>
		</div>

		<!-- Top Images Table -->
		<div class="card bg-base-200 shadow-sm mb-6">
			<div class="card-body">
				<TopImagesTable
					data={tableData.slice(0, topImagesCount)}
					{loading}
					cdnHost={import.meta.env.VITE_CDN_PUBLIC_HOST}
					days={selectedPeriod}
					showHeader={true}
				/>
			</div>
		</div>

		<!-- Sankey Diagram -->
		<div class="card bg-base-200 shadow-sm mb-6">
			<div class="card-body">
				<div class="flex items-center justify-between mb-4">
					<h2 class="card-title flex items-center gap-2">
						<ChartNetwork class="w-5 h-5" />
						Requests by Album and Variant
					</h2>

					<div class="join join-horizontal">
						<button
							class="btn btn-sm join-item {topImagesCount === 5 ? 'btn-primary' : ''}"
							onclick={() => (topImagesCount = 5)}
						>
							Top 5
						</button>
						<button
							class="btn btn-sm join-item {topImagesCount === 25 ? 'btn-primary' : ''}"
							onclick={() => (topImagesCount = 25)}
						>
							Top 25
						</button>
						<button
							class="btn btn-sm join-item {topImagesCount === 50 ? 'btn-primary' : ''}"
							onclick={() => (topImagesCount = 50)}
						>
							Top 50
						</button>
						<button
							class="btn btn-sm join-item {topImagesCount === 100 ? 'btn-primary' : ''}"
							onclick={() => (topImagesCount = 100)}
						>
							Top 100
						</button>
					</div>
				</div>

				<SankeyChart data={sankeyData} {loading} imageMetadata={sankeyData.metadata} />
			</div>
		</div>

	{/if}
</div>
