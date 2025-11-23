<script lang="ts">
	/**
	 * TopImagesSection Component
	 *
	 * Wrapper for the top images table with stats and analytics.
	 */

	import TopImagesTable from '$lib/components/charts/TopImagesTable.svelte';

	interface ImageRow {
		imageId: string;
		owner: string;
		album: string;
		filename: string;
		tags: string[];
		totalRequests: number;
		totalBandwidth: number;
		requestsByDay: Array<{ date: string; value: number }>;
		variantBreakdown: Record<string, number>;
		countryBreakdown: Record<string, number>;
	}

	const {
		tableData,
		topImagesCount,
		selectedPeriod,
		loading = false,
		cdnHost,
	}: {
		tableData: ImageRow[];
		topImagesCount: number;
		selectedPeriod: number;
		loading?: boolean;
		cdnHost: string;
	} = $props();
</script>

<div class="card bg-base-200 shadow-sm mb-6">
	<div class="card-body">
		<TopImagesTable
			data={tableData.slice(0, topImagesCount)}
			{loading}
			{cdnHost}
			days={selectedPeriod}
			showHeader={true}
		/>
	</div>
</div>
