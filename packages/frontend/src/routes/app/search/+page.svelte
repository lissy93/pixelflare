<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { Search as SearchIcon, X, Filter as FilterIcon } from 'lucide-svelte';
  import SearchBar from '$lib/components/search/SearchBar.svelte';
  import SearchResults from '$lib/components/search/SearchResults.svelte';
  import SearchFilters from '$lib/components/search/SearchFilters.svelte';
  import RecentSearches from '$lib/components/search/RecentSearches.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import { searchStore } from '$lib/stores/search.svelte';
  import type { SortOption } from '$lib/stores/search.svelte';

  // Mobile filter sheet state
  let showFilters = $state(false);

  // Desktop dropdown state
  let showDesktopFilters = $state(false);

  // Get all params from URL
  const urlQuery = $derived($page.url.searchParams.get('q') || '');
  const urlSort = $derived(($page.url.searchParams.get('sort') || 'relevance') as SortOption);
  const urlAlbum = $derived($page.url.searchParams.get('album') || undefined);

  // Support multiple tags via 'tags' param (comma-separated) or multiple 'tag' params
  const urlTags = $derived(() => {
    const tagsParam = $page.url.searchParams.get('tags');
    const tagParams = $page.url.searchParams.getAll('tag');

    if (tagsParam) {
      return tagsParam
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    } else if (tagParams.length > 0) {
      return tagParams;
    }
    return [];
  });

  const urlDateFrom = $derived($page.url.searchParams.get('from') || undefined);
  const urlDateTo = $derived($page.url.searchParams.get('to') || undefined);

  // Track previous values to prevent infinite loops
  let prevQuery = $state('');
  let prevSort = $state<SortOption>('relevance');
  let prevFilters = $state<string>('');

  // Sync store with URL on mount and when URL changes
  $effect(() => {
    const tags = urlTags();
    const filtersStr = JSON.stringify({
      album: urlAlbum,
      tags,
      dateFrom: urlDateFrom,
      dateTo: urlDateTo,
    });

    // Only update if URL values differ from previous values
    const queryChanged = urlQuery !== prevQuery;
    const sortChanged = urlSort !== prevSort;
    const filtersChanged = filtersStr !== prevFilters;

    if (!queryChanged && !sortChanged && !filtersChanged) {
      return;
    }

    // Update tracking
    prevQuery = urlQuery;
    prevSort = urlSort;
    prevFilters = filtersStr;

    // Update store (directly to avoid triggering extra searches)
    searchStore.filters = {
      album: urlAlbum,
      tags: tags.length > 0 ? tags : undefined,
      dateFrom: urlDateFrom,
      dateTo: urlDateTo,
    };
    searchStore.sort = urlSort;

    // Debounce query changes, immediate for filter/sort changes
    const immediate = !queryChanged || sortChanged || filtersChanged;
    searchStore.search(urlQuery, immediate);
  });

  function updateURL(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams($page.url.searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    goto(`?${params}`, { replaceState: true, keepFocus: true, noScroll: true });
  }

  function handleSearchInput(query: string) {
    updateURL({ q: query });
  }

  function handleSearchSubmit(query: string) {
    if (query) {
      searchStore.search(query, true);
    }
  }

  function handleClear() {
    goto('/app/search');
  }

  function handleSelectRecentSearch(query: string) {
    goto(`?q=${encodeURIComponent(query)}`);
  }

  function handleRemoveFilter(key: 'album' | 'from' | 'to') {
    updateURL({ [key]: undefined });
  }

  function handleClearAllFilters() {
    updateURL({
      album: undefined,
      tags: undefined,
      from: undefined,
      to: undefined,
      sort: undefined,
    });
  }

  function handleRemoveTag(tagToRemove: string) {
    const newTags = searchStore.filters.tags?.filter((t) => t !== tagToRemove) || [];
    updateURL({ tags: newTags.length > 0 ? newTags.join(',') : undefined });
  }

  const hasContent = $derived(
    searchStore.query ||
      searchStore.filters.album ||
      (searchStore.filters.tags && searchStore.filters.tags.length > 0)
  );
  const showResults = $derived(searchStore.results.length > 0 || hasContent);
  const hasActiveFilters = $derived(
    !!(
      searchStore.filters.album ||
      (searchStore.filters.tags && searchStore.filters.tags.length > 0) ||
      searchStore.filters.dateFrom ||
      searchStore.filters.dateTo ||
      searchStore.sort !== 'relevance'
    )
  );

  // Example searches for empty state
  const _exampleSearches = ['sunset', 'logo', 'screenshot', 'profile'];
</script>

<svelte:head>
  <title>{urlQuery ? `Search: ${urlQuery}` : 'Search Images'} - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div>
    <h1 class="text-3xl font-bold mb-2">Search Images</h1>
    <p class="opacity-70">Find images by filename, description, tags, and more</p>
  </div>

  <!-- Search Bar with Filter Button -->
  <div class="flex gap-2">
    <div class="flex-1">
      <SearchBar
        placeholder="Search images by filename or description..."
        autofocus={true}
        value={urlQuery}
        onInput={handleSearchInput}
        onSubmit={handleSearchSubmit}
        onClear={handleClear}
      />
    </div>

    <!-- Mobile Filter Button -->
    <button
      class="btn btn-square btn-lg btn-primary lg:hidden"
      onclick={() => (showFilters = true)}
    >
      <FilterIcon class="w-5 h-5" />
      {#if hasActiveFilters}
        <span class="absolute -top-1 -right-1 flex h-3 w-3">
          <span
            class="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75"
          ></span>
          <span class="relative inline-flex rounded-full h-3 w-3 bg-error"></span>
        </span>
      {/if}
    </button>

    <!-- Desktop Filter Dropdown Button -->
    <div class="relative hidden lg:block">
      <button
        class="btn btn-square h-full btn-primary"
        onclick={() => (showDesktopFilters = !showDesktopFilters)}
      >
        <FilterIcon class="w-6 h-6" />
        {#if hasActiveFilters}
          <span class="absolute -top-1 -right-1 flex h-3 w-3">
            {#if searchStore.results.length === 0 && (searchStore.query || hasActiveFilters)}
              <!-- Red pulsing when no results with filters -->
              <span
                class="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75"
              ></span>
              <span class="relative inline-flex rounded-full h-3 w-3 bg-error"></span>
            {:else}
              <!-- Accent/green when filters active with results -->
              <span class="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
            {/if}
          </span>
        {/if}
      </button>

      {#if showDesktopFilters}
        <!-- Backdrop to close dropdown -->
        <div
          class="fixed inset-0 z-40"
          role="button"
          tabindex="0"
          onclick={() => (showDesktopFilters = false)}
          onkeydown={(e) => e.key === 'Escape' && (showDesktopFilters = false)}
        ></div>

        <!-- Dropdown content -->
        <div
          class="absolute right-0 top-full mt-2 w-80 max-h-[80vh] overflow-y-auto z-50"
          role="dialog"
          tabindex="-1"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => e.key === 'Escape' && (showDesktopFilters = false)}
        >
          <SearchFilters
            {updateURL}
            onApply={() => (showDesktopFilters = false)}
            onClear={() => {
              handleClearAllFilters();
              showDesktopFilters = false;
            }}
          />
        </div>
      {/if}
    </div>
  </div>

  <!-- Mobile Filter Sheet (bottom sheet) - Shared between results and empty states -->
  {#if showFilters}
    <div
      class="lg:hidden fixed inset-0 z-50 bg-black/50"
      role="button"
      tabindex="0"
      onclick={() => (showFilters = false)}
      onkeydown={(e) => e.key === 'Escape' && (showFilters = false)}
    >
      <div
        class="absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-y-auto bg-base-100 rounded-t-2xl"
        role="dialog"
        tabindex="-1"
        onclick={(e) => e.stopPropagation()}
        onkeydown={(e) => e.key === 'Escape' && (showFilters = false)}
      >
        <div
          class="sticky top-0 bg-base-100 border-b border-base-300 p-4 flex items-center justify-between"
        >
          <h3 class="font-semibold">Filters</h3>
          <button class="btn btn-ghost btn-sm btn-circle" onclick={() => (showFilters = false)}>
            <X class="w-4 h-4" />
          </button>
        </div>
        <div class="p-4">
          <SearchFilters {updateURL} />
        </div>
      </div>
    </div>
  {/if}

  <!-- Search Metadata -->
  {#if searchStore.results.length > 0 || searchStore.loading}
    <div class="flex items-center justify-between flex-wrap gap-2">
      <p class="text-sm opacity-70">
        {#if searchStore.loading}
          Searching...
        {:else}
          Found <strong>{searchStore.totalResults}</strong>
          {searchStore.totalResults === 1 ? 'result' : 'results'}
          {#if searchStore.query}
            for "<strong>{searchStore.query}</strong>"
          {/if}
          {#if searchStore.searchTime > 0}
            <span class="opacity-50">• {searchStore.searchTime}ms</span>
          {/if}
        {/if}
      </p>

      <!-- Mobile Filter Toggle -->
      <button
        class="btn btn-sm btn-outline lg:hidden gap-2"
        onclick={() => (showFilters = !showFilters)}
      >
        <FilterIcon class="w-4 h-4" />
        Filters
        {#if hasActiveFilters}
          <span class="badge badge-primary badge-xs">●</span>
        {/if}
      </button>
    </div>
  {/if}

  <!-- Active Filter Chips -->
  {#if hasActiveFilters}
    <div class="flex flex-wrap gap-2 items-center">
      <span class="text-sm opacity-70">Active filters:</span>

      {#if searchStore.filters.album}
        <button
          class="badge badge-lg badge-primary gap-2"
          onclick={() => handleRemoveFilter('album')}
        >
          Album: {searchStore.filters.album}
          <X class="w-3 h-3" />
        </button>
      {/if}

      {#if searchStore.filters.tags && searchStore.filters.tags.length > 0}
        {#each searchStore.filters.tags as tag}
          <button class="badge badge-lg badge-primary gap-2" onclick={() => handleRemoveTag(tag)}>
            Tag: {tag}
            <X class="w-3 h-3" />
          </button>
        {/each}
      {/if}

      {#if searchStore.filters.dateFrom}
        <button
          class="badge badge-lg badge-primary gap-2"
          onclick={() => handleRemoveFilter('from')}
        >
          From: {new Date(searchStore.filters.dateFrom).toLocaleDateString()}
          <X class="w-3 h-3" />
        </button>
      {/if}

      {#if searchStore.filters.dateTo}
        <button class="badge badge-lg badge-primary gap-2" onclick={() => handleRemoveFilter('to')}>
          To: {new Date(searchStore.filters.dateTo).toLocaleDateString()}
          <X class="w-3 h-3" />
        </button>
      {/if}

      {#if searchStore.sort !== 'relevance'}
        <button
          class="badge badge-lg badge-primary gap-2"
          onclick={() => {
            searchStore.setSort('relevance');
            updateURL({ sort: undefined });
          }}
        >
          Sort: {searchStore.sort}
          <X class="w-3 h-3" />
        </button>
      {/if}

      <button class="btn btn-ghost btn-xs" onclick={handleClearAllFilters}> Clear all </button>
    </div>
  {/if}

  <!-- Results or Empty State -->
  {#if showResults}
    <div class="space-y-6">
      <SearchResults
        results={searchStore.results}
        query={searchStore.query}
        loading={searchStore.loading}
      />

      {#if searchStore.error}
        <div class="alert alert-error">
          <p>{searchStore.error}</p>
        </div>
      {/if}

      <!-- Pagination -->
      <Pagination
        hasMore={searchStore.hasMore}
        loading={searchStore.loading}
        onLoadMore={() => searchStore.loadMore()}
        totalShown={searchStore.results.length}
      />
    </div>
  {:else}
    <!-- Empty State: Placeholder + Recent Searches -->
    <div class="space-y-6">
      <div class="card bg-base-200 shadow-lg">
        <div class="card-body text-center">
          <SearchIcon class="w-16 h-16 mx-auto opacity-30" />
          <h3 class="text-xl font-semibold mt-4">Start searching</h3>
          <p class="opacity-70 mb-4">Search for images by filename, description, tags, and more</p>

          <!-- Example Searches -->
          <!-- <div class="flex flex-wrap gap-2 justify-center">
            <span class="text-sm opacity-50">Try:</span>
            {#each exampleSearches as example}
              <button
                class="badge hover:badge-outline cursor-pointer"
                onclick={() => goto(`?q=${encodeURIComponent(example)}`)}
              >
                {example}
              </button>
            {/each}
          </div> -->
        </div>
      </div>
      <RecentSearches onSelectSearch={handleSelectRecentSearch} />
    </div>
  {/if}
</div>

<!-- Search Tips Tooltip (future enhancement) -->
<div class="fixed bottom-4 right-4 z-10">
  <div class="dropdown dropdown-top dropdown-end">
    <button tabindex="0" class="btn btn-circle btn-sm opacity-50 hover:opacity-100">
      <span class="text-xs">?</span>
    </button>
    <div role="menu" class="dropdown-content card card-compact w-64 p-2 shadow bg-base-100 z-10">
      <div class="card-body">
        <h3 class="font-bold text-sm">Search Tips</h3>
        <ul class="text-xs space-y-1 opacity-70">
          <li><code>"exact phrase"</code> - exact match</li>
          <li><code>-word</code> - exclude word</li>
          <li><code>tag:nature</code> - search in tags</li>
          <li><code>Cmd/Ctrl+K</code> - focus search</li>
        </ul>
      </div>
    </div>
  </div>
</div>
