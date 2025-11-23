<script lang="ts">
	/**
	 * GeographicDistribution Component
	 *
	 * World map showing requests by country.
	 */

	import { Map as MapIcon } from 'lucide-svelte';
	import type { UsageStatsResource } from '@pixflare/shared/types';
	import { formatCompactNumber } from '$lib/utils/chart-helpers';
	import WorldMap from '$lib/components/charts/WorldMap.svelte';

	const {
		stats,
		loading = false,
	}: {
		stats: UsageStatsResource | null;
		loading?: boolean;
	} = $props();
</script>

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
