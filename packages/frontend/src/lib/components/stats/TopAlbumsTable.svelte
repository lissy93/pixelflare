<script lang="ts">
	/**
	 * TopAlbumsTable Component
	 *
	 * Displays top 10 albums by request count with image count and average requests per image.
	 */

	import { Folder } from 'lucide-svelte';
	import type { UsageStatsResource } from '@pixflare/shared/types';
	import { formatCompactNumber } from '$lib/utils/chart-helpers';

	const {
		stats,
		loading = false,
	}: {
		stats: UsageStatsResource | null;
		loading?: boolean;
	} = $props();

	// Aggregate data by album
	const topAlbums = $derived.by(() => {
		if (!stats?.image_flow || stats.image_flow.length === 0) {
			return [];
		}

		const albumMap = new Map<string, { album: string; owner: string; requests: number; images: Set<string> }>();

		for (const row of stats.image_flow) {
			const existing = albumMap.get(row.album_slug);
			if (existing) {
				existing.requests += row.requests;
				existing.images.add(row.image_id);
			} else {
				albumMap.set(row.album_slug, {
					album: row.album_slug,
					owner: row.owner,
					requests: row.requests,
					images: new Set([row.image_id]),
				});
			}
		}

		return Array.from(albumMap.values())
			.map(({ album, owner, requests, images }) => ({
				album,
				owner,
				requests,
				imageCount: images.size,
			}))
			.sort((a, b) => b.requests - a.requests)
			.slice(0, 10);
	});
</script>

<div class="card bg-base-200 shadow-sm mb-6">
	<div class="card-body">
		<h2 class="card-title flex items-center gap-2 mb-4">
			<Folder class="w-5 h-5" />
			Top Albums
		</h2>

		{#if topAlbums.length === 0}
			<div class="flex items-center justify-center py-12">
				<p class="text-base-content/60">No album data available</p>
			</div>
		{:else}
			<div class="overflow-x-auto">
				<table class="table table-sm table-zebra w-full">
					<thead>
						<tr>
							<th class="w-12">#</th>
							<th>Album</th>
							<th class="text-right">Images</th>
							<th class="text-right">Requests</th>
							<th class="text-right">Avg Requests/Image</th>
						</tr>
					</thead>
					<tbody>
						{#each topAlbums as album, index}
							<tr>
								<td class="text-base-content/60">{index + 1}</td>
								<td>
									<a
										href="/app/albums/{album.album}"
										class="link link-hover font-medium"
									>
										{album.album}
									</a>
								</td>
								<td class="text-right tabular-nums">{album.imageCount}</td>
								<td class="text-right tabular-nums">{formatCompactNumber(album.requests)}</td>
								<td class="text-right tabular-nums text-base-content/60">
									{formatCompactNumber(Math.round(album.requests / album.imageCount))}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>
