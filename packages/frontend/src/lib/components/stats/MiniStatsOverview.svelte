<script lang="ts">
	import { onMount } from 'svelte';
	import { Activity, HardDrive, Image, Database, TrendingUp } from 'lucide-svelte';
	import type { UsageStatsResource } from '@pixflare/shared/types';
	import { getUserUsageStats } from '$lib/api/client';
	import { formatBytes } from '$lib/utils/format';
	import { formatCompactNumber } from '$lib/utils/chart-helpers';
	import MiniStatCard from './MiniStatCard.svelte';
	import MiniBandwidthChart from './MiniBandwidthChart.svelte';
	import MiniCountryChart from './MiniCountryChart.svelte';

	let loading = $state(true);
	let stats = $state<UsageStatsResource | null>(null);

	onMount(() => {
		// Delay loading to not impact initial page load
		const timer = setTimeout(async () => {
			try {
				stats = await getUserUsageStats(30, 0); // Last 30 days
			} catch (err) {
				console.error('Failed to load mini stats:', err);
				stats = null;
			} finally {
				loading = false;
			}
		}, 500);

		return () => clearTimeout(timer);
	});
</script>

{#if stats?.enabled || loading}
	<div class="card bg-base-100 shadow-sm mb-6">
		<div class="card-body p-4 sm:p-6">
			<div class="flex items-center justify-between mb-3">
				<h2 class="text-base sm:text-lg font-semibold flex items-center gap-2">
					<TrendingUp class="h-4 w-4 sm:h-5 sm:w-5" />
					Quick Stats
				</h2>
				<a href="/app/stats" class="text-xs sm:text-sm link link-primary">View Full Analytics</a>
			</div>

			<!-- Mini Stat Cards -->
			<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-4">
				<MiniStatCard
					icon={Activity}
					label="Requests"
					value={formatCompactNumber(stats?.requests.total_count || 0)}
					{loading}
				/>
				<MiniStatCard
					icon={HardDrive}
					label="Bandwidth"
					value={formatBytes(stats?.bandwidth.total_bytes || 0)}
					{loading}
				/>
				<MiniStatCard
					icon={Image}
					label="Images"
					value={(stats?.storage.total_images || 0).toString()}
					{loading}
				/>
				<MiniStatCard
					icon={Database}
					label="Storage"
					value={formatBytes(stats?.storage.total_bytes || 0)}
					{loading}
				/>
			</div>

			<!-- Charts Grid -->
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
				<MiniBandwidthChart data={stats?.bandwidth.by_day || []} {loading} />
				<MiniCountryChart data={stats?.requests.by_country || {}} {loading} />
			</div>
		</div>
	</div>
{/if}
