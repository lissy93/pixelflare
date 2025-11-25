<script lang="ts">
	/**
	 * TopImagesTable Component
	 *
	 * Interactive table showing top images with preview, stats, sparklines, and more.
	 * Features: sorting, search, pagination, responsive layout (cards on mobile, table on desktop)
	 *
	 * Performance optimizations:
	 * - Progressive loading: renders images immediately, fetches stats lazily
	 * - Per-page stats fetching: only loads stats for visible paginated items
	 * - Configurable delays to prevent unnecessary fetches
	 */

	import { ArrowUpDown, ArrowUp, ArrowDown, Image as ImageIcon, Compass, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import { PAGINATION } from '@pixflare/config';
	import { formatBytes } from '$lib/utils/format';
	import { formatCompactNumber, getCountryName } from '$lib/utils/chart-helpers';
	import { buildImageUrl } from '$lib/utils/cdn';
	import { getImageStatsBatch, getImagesBatch, listImages } from '$lib/api/client';
	import { requestManager } from '$lib/utils/request-utils';
	import SparkBar from './SparkBar.svelte';
	import MiniDonutChart from './MiniDonutChart.svelte';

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

	interface ImageWithStats extends ImageRow {
		statsLoading?: boolean;
		statsLoaded?: boolean;
	}

	const {
		data,
		loading = false,
		days = 30,
		showHeader = false,
		albumMode = false,
		albumSlug,
		pageSize = PAGINATION.DEFAULT_LIMIT,
		searchLimit = 25,
		statsLoadDelay = 100,
		topCountriesMobile = 3,
		topCountriesDesktop = 5,
		maxVisibleTags = 3,
		disableInternalPagination = false,
	}: {
		data: ImageRow[];
		loading?: boolean;
		days?: number;
		showHeader?: boolean;
		albumMode?: boolean;
		albumSlug?: string;
		pageSize?: number;
		searchLimit?: number;
		statsLoadDelay?: number;
		topCountriesMobile?: number;
		topCountriesDesktop?: number;
		maxVisibleTags?: number;
		disableInternalPagination?: boolean;
	} = $props();

	type SortKey = 'filename' | 'totalRequests' | 'totalBandwidth';
	type SortDirection = 'asc' | 'desc';

	// State
	let sortKey = $state<SortKey>('totalRequests');
	let sortDirection = $state<SortDirection>('desc');
	let searchQuery = $state('');
	let searchMode = $state(false);
	let searchResults = $state<ImageWithStats[]>([]);
	let searching = $state(false);
	let imagesWithStats = $state<Map<string, ImageWithStats>>(new Map());
	let currentPage = $state(1);

	// Data source: combine incoming data with loaded stats
	const currentDataSource = $derived.by(() => {
		const source = searchMode ? searchResults : data;
		return source.map(img => {
			const cached = imagesWithStats.get(img.imageId);
			return cached || { ...img, statsLoading: false, statsLoaded: false };
		});
	});

	// Filter and sort
	const sortedData = $derived.by(() => {
		return [...currentDataSource].sort((a, b) => {
			const aVal = a[sortKey];
			const bVal = b[sortKey];

			if (typeof aVal === 'string') {
				return sortDirection === 'asc'
					? aVal.localeCompare(bVal as string)
					: (bVal as string).localeCompare(aVal);
			}

			return sortDirection === 'asc'
				? (aVal as number) - (bVal as number)
				: (bVal as number) - (aVal as number);
		});
	});

	// Pagination
	const totalPages = $derived(disableInternalPagination ? 1 : Math.ceil(sortedData.length / pageSize));
	const paginatedData = $derived(
		disableInternalPagination ? sortedData : sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)
	);

	// Search handler
	async function handleSearch() {
		const query = searchQuery.trim();
		if (!query) {
			clearSearch();
			return;
		}

		searching = true;
		searchMode = true;
		currentPage = 1;

		try {
			const response = await listImages({
				search: query,
				limit: searchLimit,
				sort: 'relevance',
				album: albumMode && albumSlug ? albumSlug : undefined,
			});

			searchResults = response.data.map(img => ({
				imageId: img.id,
				owner: img.owner,
				album: img.album,
				filename: img.filename,
				tags: img.tags,
				totalRequests: 0,
				totalBandwidth: 0,
				requestsByDay: [],
				variantBreakdown: {},
				countryBreakdown: {},
				statsLoading: false,
				statsLoaded: false,
			}));
		} catch (err) {
			console.error('Search failed:', err);
			searchResults = [];
		} finally {
			searching = false;
		}
	}

	function clearSearch() {
		searchMode = false;
		searchQuery = '';
		searchResults = [];
		currentPage = 1;
	}

	// Lazy batch stats loading - for all visible items at once
	$effect(() => {
		const items = paginatedData;

		// Skip if no items
		if (items.length === 0) return;

		// Filter items that need stats
		const itemsNeedingStats = items.filter(item => !item.statsLoading && !item.statsLoaded);
		if (itemsNeedingStats.length === 0) return;

		// Load stats after delay
		const timeoutId = setTimeout(async () => {
			// Mark all as loading
			for (const item of itemsNeedingStats) {
				imagesWithStats.set(item.imageId, { ...item, statsLoading: true });
			}
			imagesWithStats = new Map(imagesWithStats);

			try {
				const imageIds = itemsNeedingStats.map(item => item.imageId);

				// Use request manager for deduplication and caching
				const statsArray = await requestManager.batchRequest(
					imageIds,
					(ids, signal) => getImageStatsBatch(ids, days),
					{ skipCache: false }
				);

				// Fetch image details if in stats mode (not album/search)
				let imagesArray = null;
				if (!searchMode && !albumMode) {
					imagesArray = await requestManager.batchRequest(
						imageIds,
						(ids, signal) => getImagesBatch(ids),
						{ skipCache: false }
					);
				}

				// Enrich items with stats
				for (let i = 0; i < itemsNeedingStats.length; i++) {
					const item = itemsNeedingStats[i];
					const stats = statsArray[i];
					const image = imagesArray?.[i];

					const enrichedItem: ImageWithStats = {
						...item,
						tags: image?.tags || item.tags,
						totalRequests: stats.requests.total_count,
						totalBandwidth: stats.bandwidth.total_bytes,
						variantBreakdown: stats.requests.by_variant,
						countryBreakdown: stats.requests.by_country || {},
						requestsByDay: stats.requests.by_day?.map(d => ({
							date: d.date,
							value: d.count
						})) || [],
						statsLoading: false,
						statsLoaded: true,
					};
					imagesWithStats.set(item.imageId, enrichedItem);
				}

				// Trigger reactivity
				imagesWithStats = new Map(imagesWithStats);
			} catch (err) {
				console.error('Failed to fetch batch stats:', err);
				// Mark all as loaded even on error
				for (const item of itemsNeedingStats) {
					imagesWithStats.set(item.imageId, { ...item, statsLoading: false, statsLoaded: true });
				}
				imagesWithStats = new Map(imagesWithStats);
			}
		}, statsLoadDelay);

		return () => clearTimeout(timeoutId);
	});

	// Utility functions
	function toggleSort(key: SortKey) {
		if (sortKey === key) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortKey = key;
			sortDirection = 'desc';
		}
	}

	function getSortIcon(key: SortKey) {
		if (sortKey !== key) return ArrowUpDown;
		return sortDirection === 'asc' ? ArrowUp : ArrowDown;
	}

	function getTopCountries(breakdown: Record<string, number>, limit: number) {
		return Object.entries(breakdown)
			.sort((a, b) => b[1] - a[1])
			.slice(0, limit)
			.filter(([code]) => code && code.toLowerCase() !== 'xx');
	}

	function goToPage(page: number) {
		currentPage = Math.max(1, Math.min(page, totalPages));
	}
</script>

{#if loading || (searching && searchResults.length === 0)}
	<div class="flex items-center justify-center py-12">
		<span class="loading loading-spinner loading-lg text-primary"></span>
	</div>
{:else if currentDataSource.length === 0 && !searchMode}
	<div class="flex items-center justify-center py-12">
		<p class="text-base-content/60">No image data available</p>
	</div>
{:else}
	<!-- Header with search -->
	{#if showHeader}
		<div class="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
			<h2 class="card-title flex items-center gap-2">
				<ImageIcon class="w-5 h-5" />
				Top Images
			</h2>
			<div class="flex gap-3 items-center flex-wrap">
				<div class="flex-1 md:flex-initial md:w-80">
					<input
						type="text"
						placeholder="Search images (press Enter)..."
						class="input input-bordered w-full"
						bind:value={searchQuery}
						onkeydown={(e) => e.key === 'Enter' && handleSearch()}
					/>
				</div>
				{#if searchMode}
					<div class="badge badge-primary gap-2">
						Search: "{searchQuery}"
						<button class="btn btn-ghost btn-xs btn-circle" onclick={clearSearch}>✕</button>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	{#if currentDataSource.length === 0}
		<!-- Empty state -->
		<div class="flex flex-col items-center justify-center py-16 px-4">
			<div class="mb-4 p-4 bg-base-200 rounded-full">
				<Compass class="w-12 h-12 text-base-content/40" />
			</div>
			<h3 class="text-lg font-semibold mb-2">No Results Found</h3>
			<p class="text-base-content/60 text-center max-w-md mb-4">
				{#if searchMode}
					No images found for "{searchQuery}". Try adjusting your search terms.
				{:else}
					No image data available for the selected period.
				{/if}
			</p>
			{#if searchMode}
				<button class="btn btn-primary btn-sm" onclick={clearSearch}>
					Clear Search
				</button>
			{/if}
		</div>
	{:else}
		<!-- Mobile: Card Layout -->
		<div class="grid gap-4 md:hidden">
			{#each paginatedData as row (row.imageId)}
				<div class="card bg-base-100 shadow-sm">
					<div class="card-body p-4">
						<div class="flex items-start gap-3 mb-3">
							<a href="/app/albums/{row.album}/{row.filename}">
								<img
									src={buildImageUrl(row.owner, row.album, row.filename, 'w128')}
									alt={row.filename}
									class="w-16 h-16 rounded object-cover hover:opacity-80 transition-opacity"
									loading="lazy"
								/>
							</a>
							<div class="min-w-0 flex-1">
								<a
									href="/app/albums/{row.album}/{row.filename}"
									class="font-medium block hover:underline truncate"
									title={row.filename}
								>
									{row.filename}
								</a>
								<div class="text-xs opacity-60 flex gap-1 items-center flex-wrap mt-1">
									<a href="/app/albums/{row.album}" class="hover:underline">{row.album}</a>
									{#if row.tags && row.tags.length > 0}
										<span>·</span>
										{#each row.tags as tag, i}
											<a href="/app/tags/{tag}" class="hover:underline">#{tag}</a>{#if i < row.tags.length - 1}<span>,</span>{/if}
										{/each}
									{/if}
								</div>
							</div>
						</div>

						{#if row.statsLoading}
							<!-- Stats skeleton -->
							<div class="grid grid-cols-2 gap-3">
								<div class="skeleton h-12 w-full"></div>
								<div class="skeleton h-12 w-full"></div>
							</div>
							<div class="skeleton h-8 w-full mt-2"></div>
							<div class="flex gap-4 mt-2">
								<div class="skeleton h-10 w-10 rounded-full"></div>
								<div class="skeleton h-6 w-24"></div>
							</div>
						{:else}
							<div class="grid grid-cols-2 gap-3 text-sm">
								<div>
									<div class="text-xs opacity-60">Requests</div>
									<div class="font-semibold tabular-nums">{formatCompactNumber(row.totalRequests)}</div>
								</div>
								<div>
									<div class="text-xs opacity-60">Bandwidth</div>
									<div class="font-semibold tabular-nums">{formatBytes(row.totalBandwidth)}</div>
								</div>
							</div>

							{#if row.requestsByDay.length > 0}
								<div class="mt-2">
									<div class="text-xs opacity-60 mb-1">Trend</div>
									<!-- <SparkBar data={row.requestsByDay} height="32px" /> -->
								</div>
							{/if}

							<div class="flex gap-4 items-center mt-2">
								{#if Object.keys(row.variantBreakdown).length > 0}
									<div class="flex items-center gap-2 flex-col items-baseline flex-1">
										<span class="text-xs opacity-60">Variants</span>
										<!-- <MiniDonutChart
											data={row.variantBreakdown}
											total={row.totalRequests}
											size={40}
										/> -->
									</div>
								{/if}
								{#if Object.keys(row.countryBreakdown).length > 0}
									{@const validCountries = getTopCountries(row.countryBreakdown, topCountriesMobile)}
									{#if validCountries.length > 0}
										<div class="flex items-center gap-2 flex-col items-baseline flex-1">
											<span class="text-xs opacity-60">Countries</span>
											<div class="flex gap-1">
												{#each validCountries as [code, count]}
													<div class="tooltip" data-tip={`${getCountryName(code)}: ${formatCompactNumber(count)}`}>
														<img
															src="https://flagcdn.com/w40/{code.toLowerCase()}.png"
															alt={getCountryName(code)}
															class="inline outline-none border-none h-3 w-5 rounded-sm object-cover"
														/>
													</div>
												{/each}
											</div>
										</div>
									{/if}
								{/if}
							</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>

		<!-- Desktop: Table Layout -->
		<div class="hidden md:block overflow-x-auto">
			<table class="table table-sm table-zebra w-full">
				<thead>
					<tr>
						<th class="w-48">Image</th>
						<th class="w-24">
							<button class="btn btn-ghost gap-1" onclick={() => toggleSort('totalRequests')}>
								{#if sortKey === 'totalRequests'}
									{@const Icon = getSortIcon('totalRequests')}
									Requests <Icon class="w-3 h-3" />
								{:else}
									Requests <ArrowUpDown class="w-3 h-3" />
								{/if}
							</button>
						</th>
						<th class="w-28">
							<button class="btn btn-ghost gap-1" onclick={() => toggleSort('totalBandwidth')}>
								{#if sortKey === 'totalBandwidth'}
									{@const Icon = getSortIcon('totalBandwidth')}
									Bandwidth <Icon class="w-3 h-3" />
								{:else}
									Bandwidth <ArrowUpDown class="w-3 h-3" />
								{/if}
							</button>
						</th>
						<th class="w-24">Trend</th>
						<th class="w-16">Variants</th>
						<th class="w-32">Top Countries</th>
					</tr>
				</thead>
				<tbody>
					{#each paginatedData as row (row.imageId)}
						<tr>
							<td class="max-w-48">
								<div class="flex items-center gap-2">
									<a href="/app/albums/{row.album}/{row.filename}" class="flex-shrink-0">
										<img
											src={buildImageUrl(row.owner, row.album, row.filename, 'w128')}
											alt={row.filename}
											class="w-10 h-10 rounded object-cover hover:opacity-80 transition-opacity"
											loading="lazy"
										/>
									</a>
									<div class="min-w-0 flex-1">
										<a
											href="/app/albums/{row.album}/{row.filename}"
											class="font-medium text-sm block hover:underline truncate"
											title={row.filename}
										>
											{row.filename}
										</a>
										<div class="text-xs opacity-60 truncate">
											<a href="/app/albums/{row.album}" class="hover:underline">{row.album}</a>
											{#if row.tags && row.tags.length > 0}
												<span>·</span>
												{#each row.tags.slice(0, maxVisibleTags) as tag, i}
													<a href="/app/tags/{tag}" class="hover:underline">#{tag}</a>{#if i < Math.min(row.tags.length, maxVisibleTags) - 1}<span>,</span>{/if}
												{/each}
												{#if row.tags.length > maxVisibleTags}
													<span class="opacity-40">+{row.tags.length - maxVisibleTags}</span>
												{/if}
											{/if}
										</div>
									</div>
								</div>
							</td>
							{#if row.statsLoading}
								<td><div class="skeleton h-4 w-16"></div></td>
								<td><div class="skeleton h-4 w-16"></div></td>
								<td><div class="skeleton h-5 w-20"></div></td>
								<td><div class="skeleton h-12 w-12 rounded-full"></div></td>
								<td><div class="skeleton h-4 w-24"></div></td>
							{:else}
								<td class="tabular-nums">{formatCompactNumber(row.totalRequests)}</td>
								<td class="tabular-nums">{formatBytes(row.totalBandwidth)}</td>
								<td>
									{#if row.requestsByDay.length > 0}
										<div class="w-20">
											<SparkBar data={row.requestsByDay} height="20px" />
										</div>
									{:else}
										<span class="text-xs text-base-content/40">-</span>
									{/if}
								</td>
								<td>
									{#if Object.keys(row.variantBreakdown).length > 0}
										<MiniDonutChart
											data={row.variantBreakdown}
											total={row.totalRequests}
										/>
									{:else}
										<span class="text-xs text-base-content/40">N/A</span>
									{/if}
								</td>
								<td>
									{#if Object.keys(row.countryBreakdown).length > 0}
										{@const validCountries = getTopCountries(row.countryBreakdown, topCountriesDesktop)}
										{#if validCountries.length > 0}
											<div class="flex gap-1">
												{#each validCountries as [code, count]}
													<div class="tooltip" data-tip={`${getCountryName(code)}: ${formatCompactNumber(count)}`}>
														<img
															src="https://flagcdn.com/w40/{code.toLowerCase()}.png"
															alt={getCountryName(code)}
															class="inline outline-none border-none h-3 w-5 rounded-xs object-cover"
														/>
													</div>
												{/each}
											</div>
										{:else}
											<span class="text-xs text-base-content/40">-</span>
										{/if}
									{:else}
										<span class="text-xs text-base-content/40">-</span>
									{/if}
								</td>
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!-- Pagination -->
		{#if totalPages > 1}
			<div class="flex items-center justify-between mt-6 gap-4">
				<div class="text-sm text-base-content/60">
					Showing {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, sortedData.length)} of {sortedData.length}
				</div>
				<div class="join">
					<button
						class="join-item btn btn-sm"
						onclick={() => goToPage(currentPage - 1)}
						disabled={currentPage === 1}
					>
						<ChevronLeft class="w-4 h-4" />
					</button>
					{#each Array.from({ length: totalPages }, (_, i) => i + 1) as page}
						{#if page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)}
							<button
								class="join-item btn btn-sm {page === currentPage ? 'btn-primary' : ''}"
								onclick={() => goToPage(page)}
							>
								{page}
							</button>
						{:else if page === currentPage - 2 || page === currentPage + 2}
							<button class="join-item btn btn-sm btn-disabled">...</button>
						{/if}
					{/each}
					<button
						class="join-item btn btn-sm"
						onclick={() => goToPage(currentPage + 1)}
						disabled={currentPage === totalPages}
					>
						<ChevronRight class="w-4 h-4" />
					</button>
				</div>
			</div>
		{/if}
	{/if}
{/if}
