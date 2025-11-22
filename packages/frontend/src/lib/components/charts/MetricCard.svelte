<script lang="ts">
	/**
	 * MetricCard Component
	 *
	 * Enhanced metric display card with trend indicator and icon.
	 */

	import { TrendingUp, TrendingDown } from 'lucide-svelte';
	import type { ComponentType } from 'svelte';
	import { formatPercentage } from '$lib/utils/chart-helpers';

	const {
		icon,
		title,
		value,
		trend,
		description,
		loading = false,
	}: {
		icon: ComponentType;
		title: string;
		value: string;
		trend?: number;
		description?: string;
		loading?: boolean;
	} = $props();

	let trendColor = $derived(
		trend === undefined ? '' : trend > 0 ? 'text-success' : trend < 0 ? 'text-error' : 'text-base-content/60'
	);

	let trendIcon = $derived(
		trend === undefined ? null : trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : null
	);
</script>

<div class="card bg-base-100 shadow-sm">
	<div class="card-body p-6">
		{#if loading}
			<div class="flex items-center justify-center h-24">
				<span class="loading loading-spinner loading-md text-primary"></span>
			</div>
		{:else}
			<div class="flex items-start justify-between">
				<div class="flex-1">
					<div class="flex items-center gap-2 text-base-content/60">
						<icon class="h-4 w-4" />
						<span class="text-sm font-medium">{title}</span>
					</div>

					<div class="mt-2">
						<p class="text-3xl font-bold text-base-content">{value}</p>
					</div>

					{#if trend !== undefined}
						<div class="mt-2 flex items-center gap-1.5 text-sm {trendColor}">
							{#if trendIcon}
								<trendIcon class="h-4 w-4" />
							{/if}
							<span class="font-medium">{formatPercentage(trend)}</span>
							<span class="text-base-content/60">vs previous period</span>
						</div>
					{/if}

					{#if description}
						<p class="mt-2 text-sm text-base-content/60">{description}</p>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>
