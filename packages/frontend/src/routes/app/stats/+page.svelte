<script lang="ts">
	import { untrack } from 'svelte';
	import { slide } from 'svelte/transition';
	import { BarChart3, ChevronDown } from 'lucide-svelte';
	import type { UsageStatsResource } from '@pixflare/shared/types';
	import { getUserUsageStats, getImage } from '$lib/api/client';
	import { handleError } from '$lib/utils/errors';
	import { t, m } from '$lib/utils/language';
	import MetricsOverview from '$lib/components/stats/MetricsOverview.svelte';
	import TrafficChart from '$lib/components/stats/TrafficChart.svelte';
	import GeographicDistribution from '$lib/components/stats/GeographicDistribution.svelte';
	import TopImagesSection from '$lib/components/stats/TopImagesSection.svelte';
	import TopAlbumsTable from '$lib/components/stats/TopAlbumsTable.svelte';
	import VariantBandwidthChart from '$lib/components/stats/VariantBandwidthChart.svelte';
	import BandwidthEfficiency from '$lib/components/stats/BandwidthEfficiency.svelte';
	import RequestsFlowDiagram from '$lib/components/stats/RequestsFlowDiagram.svelte';

	let loading = $state(true);
	let stats = $state<UsageStatsResource | null>(null);
	let previousStats = $state<UsageStatsResource | null>(null);
	let selectedPeriod = $state(30);
	let topImagesCount = $state(25);
	let showMoreExpanded = $state(false);
	let shouldLoadAdvanced = $state(false);
	let cdnHost = $state<string>(import.meta.env.VITE_CDN_PUBLIC_HOST);

	// Transform image flow data for the table (shared by multiple components)
	const tableData = $derived.by(() => {
		if (!stats?.image_flow || stats.image_flow.length === 0) return [];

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
					tags: [],
					totalRequests: row.requests,
					totalBandwidth: 0,
					variantBreakdown: { [variant]: row.requests },
					countryBreakdown: {},
				});
			}
		}

		return Array.from(imageMap.values())
			.sort((a, b) => b.totalRequests - a.totalRequests)
			.map((row) => ({
				...row,
				requestsByDay: [] as Array<{ date: string; value: number }>,
			}));
	});

	async function loadStats() {
		loading = true;
		try {
			// Fetch current period stats
			stats = await getUserUsageStats(selectedPeriod, 0);

			// Extract CDN host from first image if available
			if (stats?.image_flow?.[0]) {
				getImage(stats.image_flow[0].image_id)
					.then(img => {
						if (img?.urls?.default) cdnHost = new URL(img.urls.default).host;
					})
					.catch(err => handleError(err, { operation: 'Extract CDN host from image' }));
			}

			// After current period loads, fetch previous period for comparison
			getUserUsageStats(selectedPeriod, selectedPeriod)
				.then(data => {
					previousStats = data;
				})
				.catch(err => {
					handleError(err, { operation: 'Load previous period stats' });
					previousStats = null;
				});
		} catch (err) {
			handleError(err, { operation: 'Load usage stats' });
			stats = null;
			previousStats = null;
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		const period = selectedPeriod;
		untrack(() => {
			loadStats();
		});
	});

	$effect(() => {
		if (showMoreExpanded && !shouldLoadAdvanced) {
			shouldLoadAdvanced = true;
		}
	});

	// Translations
	const title = $derived.by(() => t(m.stats_title));
	const subtitle = $derived.by(() => t(m.stats_subtitle));
	const notEnabledTitle = $derived.by(() => t(m.stats_notEnabled_title));
	const notEnabledDescription = $derived.by(() => t(m.stats_notEnabled_description));
	const period7days = $derived.by(() => t(m.stats_period_days7));
	const period30days = $derived.by(() => t(m.stats_period_days30));
	const period90days = $derived.by(() => t(m.stats_period_days90));
	const showLess = $derived.by(() => t(m.stats_action_showLess));
	const showMore = $derived.by(() => t(m.stats_action_showMore));
</script>

<svelte:head>
	<title>Analytics Dashboard - PixFlare</title>
</svelte:head>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<!-- Header -->
	<div class="mb-6">
		<div class="flex items-center justify-between">
			<div>
				<h1 class="text-3xl font-bold">{title}</h1>
				<p class="text-base-content/60 mt-1">{subtitle}</p>
			</div>

			<div class="join join-horizontal">
				<button
					class="btn btn-sm join-item {selectedPeriod === 7 ? 'btn-primary' : ''}"
					onclick={() => (selectedPeriod = 7)}
				>
					{period7days}
				</button>
				<button
					class="btn btn-sm join-item {selectedPeriod === 30 ? 'btn-primary' : ''}"
					onclick={() => (selectedPeriod = 30)}
				>
					{period30days}
				</button>
				<button
					class="btn btn-sm join-item {selectedPeriod === 90 ? 'btn-primary' : ''}"
					onclick={() => (selectedPeriod = 90)}
				>
					{period90days}
				</button>
			</div>
		</div>
	</div>

	{#if !stats?.enabled}
		<div class="card bg-base-100 shadow-sm">
			<div class="card-body text-center py-12">
				<BarChart3 class="w-16 h-16 mx-auto mb-4 opacity-50" />
				<h3 class="text-xl font-semibold mb-2">{notEnabledTitle}</h3>
				<p class="text-base-content/60">
					{notEnabledDescription}
				</p>
			</div>
		</div>
	{:else}
		<!-- Key Metrics Overview -->
		<MetricsOverview {stats} {previousStats} {loading} />

		<!-- Traffic and Geographic Distribution -->
		<div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
			<TrafficChart {stats} {loading} />
			<GeographicDistribution {stats} {loading} />
		</div>

		<!-- Top Images Table -->
		<TopImagesSection
			{tableData}
			{topImagesCount}
			selectedPeriod={selectedPeriod}
			{loading}
			{cdnHost}
		/>

		<!-- Show More Button -->
		<div class="mb-6">
			<button
				class="btn btn-block"
				onclick={() => (showMoreExpanded = !showMoreExpanded)}
			>
				<span>{showMoreExpanded ? showLess : showMore}</span>
				<ChevronDown class="w-4 h-4 transition-transform {showMoreExpanded ? 'rotate-180' : ''}" />
			</button>
		</div>

		{#if showMoreExpanded}
			<div transition:slide={{ duration: 300 }}>
				{#if shouldLoadAdvanced}
					<!-- Top Albums Table -->
					<TopAlbumsTable {stats} {loading} />

					<!-- Bandwidth variant stats -->
					<div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
						<VariantBandwidthChart {stats} {loading} />
						<div class="col-span-1 md:col-span-3">
							<BandwidthEfficiency {stats} {loading} />
						</div>
					</div>

					<!-- Requests Flow Diagram -->
					<RequestsFlowDiagram {stats} {loading} bind:topImagesCount />
				{/if}
			</div>
		{/if}
	{/if}
</div>
