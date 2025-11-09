<script lang="ts">
  import { onMount } from 'svelte';
  import { Filter, X, Loader2, Calendar } from 'lucide-svelte';
  import { searchStore } from '$lib/stores/search.svelte';
  import { tagsStore } from '$lib/stores/tags.svelte';
  import { listAlbums } from '$lib/api/client';
  import type { AlbumResource } from '$shared/types';
  import type { SortOption } from '$lib/stores/search.svelte';

  interface Props {
    updateURL: (updates: Record<string, string | undefined>) => void;
  }

  let { updateURL }: Props = $props();

  let albums = $state<AlbumResource[]>([]);

  onMount(async () => {
    tagsStore.fetch();
    try {
      const response = await listAlbums();
      albums = response.data;
    } catch (err) {
      console.warn('Failed to load albums:', err);
    }
  });

  function handleSortChange(sort: SortOption) {
    updateURL({ sort: sort === 'relevance' ? undefined : sort });
  }

  function handleAlbumChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    const album = target.value || undefined;
    updateURL({ album });
  }

  function handleTagClick(tag: string) {
    const currentTag = searchStore.filters.tag;
    const newTag = currentTag === tag ? undefined : tag;
    updateURL({ tag: newTag });
  }

  function handleDateFromChange(e: Event) {
    const target = e.target as HTMLInputElement;
    const dateFrom = target.value || undefined;
    updateURL({ from: dateFrom });
  }

  function handleDateToChange(e: Event) {
    const target = e.target as HTMLInputElement;
    const dateTo = target.value || undefined;
    updateURL({ to: dateTo });
  }

  function clearAllFilters() {
    updateURL({
      album: undefined,
      tag: undefined,
      from: undefined,
      to: undefined,
      sort: undefined
    });
  }
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <div class="flex items-center justify-between">
      <h3 class="card-title text-lg gap-2">
        Filters
        {#if searchStore.filters.album || searchStore.filters.tag || searchStore.filters.dateFrom || searchStore.filters.dateTo || searchStore.sort !== 'relevance'}
          <span class="badge badge-primary badge-sm">Active</span>
        {/if}
        {#if searchStore.loading}
          <Loader2 class="w-4 h-4 animate-spin opacity-50" aria-label="Updating results" />
        {/if}
      </h3>
    </div>

    <div class="space-y-4 mt-4">
      <!-- Sort Options -->
      <div class="form-control">
        <label class="label">
          <span class="label-text font-medium">Sort by</span>
        </label>
        <div class="btn-group btn-group-vertical sm:btn-group-horizontal w-full">
          <button
            class="btn btn-sm flex-1"
            class:btn-active={searchStore.sort === 'relevance'}
            onclick={() => handleSortChange('relevance')}
          >
            Relevance
          </button>
          <button
            class="btn btn-sm flex-1"
            class:btn-active={searchStore.sort === 'recent'}
            onclick={() => handleSortChange('recent')}
          >
            Recent
          </button>
          <button
            class="btn btn-sm flex-1"
            class:btn-active={searchStore.sort === 'bytes'}
            onclick={() => handleSortChange('bytes')}
          >
            Size
          </button>
        </div>
      </div>

      <div class="divider my-2"></div>

      <!-- Album Filter -->
      <div class="form-control">
        <label for="album-filter" class="label">
          <span class="label-text font-medium">Album</span>
        </label>
        <select
          id="album-filter"
          class="select select-bordered select-sm
                 focus:select-primary focus:outline-none focus-within:select-primary focus-within:outline-none
                 transition-colors duration-200"
          value={searchStore.filters.album || ''}
          onchange={handleAlbumChange}
          disabled={searchStore.loading}
        >
          <option value="">All Albums</option>
          {#each albums as album (album.album)}
            <option value={album.album}>{album.title}</option>
          {/each}
        </select>
      </div>

      <!-- Tags Filter -->
      {#if tagsStore.tags.length > 0}
        <div class="form-control">
          <div class="label">
            <span class="label-text font-medium">Tag</span>
          </div>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
            {#each tagsStore.tags as tagObj (tagObj.tag)}
              <button
                type="button"
                class="badge badge-lg cursor-pointer transition-all"
                class:badge-primary={searchStore.filters.tag === tagObj.tag}
                class:badge-outline={searchStore.filters.tag !== tagObj.tag}
                class:hover:badge-primary={searchStore.filters.tag !== tagObj.tag}
                style={tagObj.color && searchStore.filters.tag === tagObj.tag ? `background-color: ${tagObj.color}; border-color: ${tagObj.color};` : tagObj.color && searchStore.filters.tag !== tagObj.tag ? `border-color: ${tagObj.color}; color: ${tagObj.color};` : ''}
                onclick={() => handleTagClick(tagObj.tag)}
                disabled={searchStore.loading}
                aria-pressed={searchStore.filters.tag === tagObj.tag}
              >
                {tagObj.tag}
              </button>
            {/each}
          </div>
        </div>
      {/if}

      <div class="divider my-2"></div>

      <!-- Date Range -->
      <div class="form-control">
        <label class="label">
          <span class="label-text font-medium">
            <Calendar class="w-4 h-4 inline mr-1" />
            Date Range
          </span>
        </label>
        <div class="space-y-2">
          <input
            type="date"
            class="input input-bordered input-sm w-full
                   focus:input-primary focus:outline-none
                   transition-colors duration-200"
            value={searchStore.filters.dateFrom || ''}
            onchange={handleDateFromChange}
            placeholder="From"
            aria-label="Filter from date"
          />
          <input
            type="date"
            class="input input-bordered input-sm w-full
                   focus:input-primary focus:outline-none
                   transition-colors duration-200"
            value={searchStore.filters.dateTo || ''}
            onchange={handleDateToChange}
            placeholder="To"
            aria-label="Filter to date"
          />
        </div>
      </div>

      <!-- Clear Button -->
      {#if searchStore.filters.album || searchStore.filters.tag || searchStore.filters.dateFrom || searchStore.filters.dateTo || searchStore.sort !== 'relevance'}
        <button
          class="btn btn-ghost btn-sm w-full gap-2 mt-4"
          onclick={clearAllFilters}
          disabled={searchStore.loading}
        >
          <X class="w-4 h-4" />
          Clear All Filters
        </button>
      {/if}
    </div>
  </div>
</div>
