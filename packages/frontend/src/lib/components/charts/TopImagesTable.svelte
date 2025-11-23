<script lang="ts">
	/**
	 * TopImagesTable Component
	 *
	 * Interactive table showing top images with preview, stats, sparklines, and more.
	 * Features: sorting, search, pagination, responsive layout (cards on mobile, table on desktop)
	 */

	import { ArrowUpDown, ArrowUp, ArrowDown, Image as ImageIcon, Compass, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import { formatBytes } from '$lib/utils/format';
	import { formatCompactNumber, getCountryName } from '$lib/utils/chart-helpers';
	import { buildCdnUrl } from '@pixflare/shared/urls';
	import { getImageStats, getImage, listImages } from '$lib/api/client';
	import SparkBar from './SparkBar.svelte';
	import MiniDonutChart from './MiniDonutChart.svelte';

	// Constants
	const PAGE_SIZE = 5;
	const SEARCH_LIMIT = 25;
	const TOP_COUNTRIES_MOBILE = 3;
	const TOP_COUNTRIES_DESKTOP = 5;
	const MAX_VISIBLE_TAGS = 3;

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
		data,
		loading = false,
		cdnHost,
		days = 30,
		showHeader = false,
	}: {
		data: ImageRow[];
		loading?: boolean;
		cdnHost: string;
		days?: number;
		showHeader?: boolean;
	} = $props();

	type SortKey = 'filename' | 'totalRequests' | 'totalBandwidth';
	type SortDirection = 'asc' | 'desc';

	// State
	let sortKey = $state<SortKey>('totalRequests');
	let sortDirection = $state<SortDirection>('desc');
	let searchQuery = $state('');
	let searchMode = $state(false);
	let searchResults = $state<ImageRow[]>([]);
	let searching = $state(false);
	let enrichedData = $state<ImageRow[]>([]);
	let enriching = $state(false);
	let currentPage = $state(1);

	// Data source management
	const currentDataSource = $derived(searchMode ? searchResults : data);

	// Filter and sort
	const sortedData = $derived.by(() => {
		return [...enrichedData].sort((a, b) => {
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
	const totalPages = $derived(Math.ceil(sortedData.length / PAGE_SIZE));
	const paginatedData = $derived(
		sortedData.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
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
				limit: SEARCH_LIMIT,
				sort: 'relevance'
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

	// Data enrichment
	$effect(() => {
		const currentData = currentDataSource;
		enrichedData = currentData.map(row => ({ ...row }));

		enriching = true;
		Promise.all(
			currentData.map(async (row) => {
				try {
					if (searchMode) {
						const stats = await getImageStats(row.imageId, days);
						return {
							...row,
							totalBandwidth: stats.bandwidth.total_bytes,
							variantBreakdown: stats.requests.by_variant,
							countryBreakdown: stats.requests.by_country || {},
							requestsByDay: stats.requests.by_day?.map(d => ({
								date: d.date,
								value: d.count
							})) || [],
						};
					} else {
						const [stats, image] = await Promise.all([
							getImageStats(row.imageId, days),
							getImage(row.imageId)
						]);
						return {
							...row,
							tags: image.tags,
							totalBandwidth: stats.bandwidth.total_bytes,
							variantBreakdown: stats.requests.by_variant,
							countryBreakdown: stats.requests.by_country || {},
							requestsByDay: stats.requests.by_day?.map(d => ({
								date: d.date,
								value: d.count
							})) || [],
						};
					}
				} catch (err) {
					console.error(`Failed to fetch data for ${row.imageId}:`, err);
					return row;
				}
			})
		).then(enriched => {
			enrichedData = enriched;
			enriching = false;
		});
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

{#if loading || (searching && !enriching)}
	<div class="flex items-center justify-center py-12">
		<span class="loading loading-spinner loading-lg text-primary"></span>
	</div>
{:else if enrichedData.length === 0 && !searchMode}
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

	{#if enriching}
		<!-- Skeleton loader - representative of actual UI -->
		<div class="space-y-4">
			<!-- Mobile skeleton -->
			<div class="grid gap-4 md:hidden">
				{#each Array(PAGE_SIZE) as _, i (i)}
					<div class="card bg-base-100 shadow-sm">
						<div class="card-body p-4">
							<div class="flex items-start gap-3 mb-3">
								<div class="skeleton w-16 h-16 rounded"></div>
								<div class="flex-1 space-y-2">
									<div class="skeleton h-4 w-3/4"></div>
									<div class="skeleton h-3 w-1/2"></div>
								</div>
							</div>
							<div class="grid grid-cols-2 gap-3">
								<div class="skeleton h-8 w-full"></div>
								<div class="skeleton h-8 w-full"></div>
							</div>
							<div class="skeleton h-8 w-full mt-2"></div>
							<div class="flex gap-4 mt-2">
								<div class="skeleton h-10 w-10 rounded-full"></div>
								<div class="skeleton h-6 w-24"></div>
							</div>
						</div>
					</div>
				{/each}
			</div>

			<!-- Desktop skeleton -->
			<div class="hidden md:block overflow-x-auto">
				<table class="table table-sm w-full">
					<thead>
						<tr>
							<th class="w-48">Image</th>
							<th class="w-24">Requests</th>
							<th class="w-28">Bandwidth</th>
							<th class="w-24">Trend</th>
							<th class="w-16">Variants</th>
							<th class="w-32">Top Countries</th>
						</tr>
					</thead>
					<tbody>
						{#each Array(PAGE_SIZE) as _, i (i)}
							<tr>
								<td>
									<div class="flex items-center gap-2">
										<div class="skeleton w-10 h-10 rounded"></div>
										<div class="flex-1 space-y-2">
											<div class="skeleton h-3 w-32"></div>
											<div class="skeleton h-3 w-20"></div>
										</div>
									</div>
								</td>
								<td><div class="skeleton h-4 w-16"></div></td>
								<td><div class="skeleton h-4 w-16"></div></td>
								<td><div class="skeleton h-5 w-20"></div></td>
								<td><div class="skeleton h-12 w-12 rounded-full"></div></td>
								<td><div class="skeleton h-4 w-24"></div></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{:else if enrichedData.length === 0}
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
									src={buildCdnUrl(cdnHost, row.owner, row.album, row.filename) + '/w128'}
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
								<SparkBar data={row.requestsByDay} height="32px" />
							</div>
						{/if}

						<div class="flex gap-4 items-center mt-2">
							{#if Object.keys(row.variantBreakdown).length > 0}
								<div class="flex items-center gap-2 flex-col items-baseline flex-1">
									<span class="text-xs opacity-60">Variants</span>
									<MiniDonutChart
										data={row.variantBreakdown}
										total={row.totalRequests}
										size={40}
									/>
								</div>
							{/if}
							{#if Object.keys(row.countryBreakdown).length > 0}
								{@const validCountries = getTopCountries(row.countryBreakdown, TOP_COUNTRIES_MOBILE)}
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
											src={buildCdnUrl(cdnHost, row.owner, row.album, row.filename) + '/w128'}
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
												{#each row.tags.slice(0, MAX_VISIBLE_TAGS) as tag, i}
													<a href="/app/tags/{tag}" class="hover:underline">#{tag}</a>{#if i < Math.min(row.tags.length, MAX_VISIBLE_TAGS) - 1}<span>,</span>{/if}
												{/each}
												{#if row.tags.length > MAX_VISIBLE_TAGS}
													<span class="opacity-40">+{row.tags.length - MAX_VISIBLE_TAGS}</span>
												{/if}
											{/if}
										</div>
									</div>
								</div>
							</td>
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
									{@const validCountries = getTopCountries(row.countryBreakdown, TOP_COUNTRIES_DESKTOP)}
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
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!-- Pagination -->
		{#if totalPages > 1}
			<div class="flex items-center justify-between mt-6 gap-4">
				<div class="text-sm text-base-content/60">
					Showing {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, sortedData.length)} of {sortedData.length}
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
