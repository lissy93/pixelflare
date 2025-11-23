<script lang="ts">
	/**
	 * MetricsOverview Component
	 *
	 * Displays key metrics cards with trend indicators.
	 * Shows: Total Requests, Total Bandwidth, Images Served, Storage Used, Avg Request Size
	 */

	import { Activity, HardDrive, TrendingUp, Image as ImageIcon, Database } from 'lucide-svelte';
	import type { UsageStatsResource } from '@pixflare/shared/types';
	import { formatBytes } from '$lib/utils/format';
	import { formatCompactNumber, calculatePercentageChange } from '$lib/utils/chart-helpers';
	import { t, m } from '$lib/utils/language';
	import MetricCard from '$lib/components/charts/MetricCard.svelte';

	const {
		stats,
		previousStats,
		loading = false,
	}: {
		stats: UsageStatsResource | null;
		previousStats: UsageStatsResource | null;
		loading?: boolean;
	} = $props();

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

	const storageTrend = $derived(
		stats && previousStats
			? calculatePercentageChange(stats.storage.total_bytes, previousStats.storage.total_bytes)
			: undefined
	);

	// Translations
	const totalRequests = $derived.by(() => t(m.stats_metrics_totalRequests));
	const totalBandwidth = $derived.by(() => t(m.stats_metrics_totalBandwidth));
	const imagesServed = $derived.by(() => t(m.stats_metrics_imagesServed));
	const storageUsed = $derived.by(() => t(m.stats_metrics_storageUsed));
	const avgRequestSizeLabel = $derived.by(() => t(m.stats_metrics_avgRequestSize));
</script>

<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
	<MetricCard
		icon={Activity}
		title={totalRequests}
		value={formatCompactNumber(stats?.requests.total_count || 0)}
		trend={requestsTrend}
		{loading}
	/>

	<MetricCard
		icon={TrendingUp}
		title={totalBandwidth}
		value={formatBytes(stats?.bandwidth.total_bytes || 0)}
		trend={bandwidthTrend}
		{loading}
	/>

	<MetricCard
		icon={ImageIcon}
		title={imagesServed}
		value={stats?.storage.total_images.toString() || '0'}
		trend={imagesTrend}
		{loading}
	/>

	<MetricCard
		icon={Database}
		title={storageUsed}
		value={formatBytes(stats?.storage.total_bytes || 0)}
		trend={storageTrend}
		{loading}
	/>

	<MetricCard
		icon={HardDrive}
		title={avgRequestSizeLabel}
		value={formatBytes(avgRequestSize)}
		trend={avgRequestSizeTrend}
		{loading}
	/>
</div>
