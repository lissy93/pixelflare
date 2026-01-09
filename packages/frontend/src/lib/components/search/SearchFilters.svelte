<script lang="ts">
  import { onMount } from 'svelte';
  import { X, Loader2, Calendar, Check } from 'lucide-svelte';
  import { searchStore } from '$lib/stores/search.svelte';
  import { tagsStore } from '$lib/stores/tags.svelte';
  import { listAlbums } from '$lib/api/client';
  import type { AlbumResource } from '$shared/types';
  import type { SortOption } from '$lib/stores/search.svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    updateURL: (updates: Record<string, string | undefined>) => void;
    onApply?: () => void;
    onClear?: () => void;
  }

  const { updateURL, onApply, onClear }: Props = $props();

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
    const currentTags = searchStore.filters.tags || [];
    let newTags: string[];

    if (currentTags.includes(tag)) {
      // Remove tag
      newTags = currentTags.filter((t) => t !== tag);
    } else {
      // Add tag
      newTags = [...currentTags, tag];
    }

    // Update URL with comma-separated tags or undefined
    updateURL({ tags: newTags.length > 0 ? newTags.join(',') : undefined });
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

  function _clearAllFilters() {
    updateURL({
      album: undefined,
      tags: undefined,
      from: undefined,
      to: undefined,
      sort: undefined,
    });
  }
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <div class="flex items-center justify-between">
      <h3 class="card-title text-lg gap-2">
        Filters
        {#if searchStore.filters.album || (searchStore.filters.tags && searchStore.filters.tags.length > 0) || searchStore.filters.dateFrom || searchStore.filters.dateTo || searchStore.sort !== 'relevance'}
          <span class="badge badge-primary badge-sm">Active</span>
        {/if}
        {#if searchStore.loading}
          <Loader2
            class="w-4 h-4 animate-spin opacity-50"
            aria-label={t(m.search_updatingResults)}
          />
        {/if}
      </h3>
    </div>

    <div class="space-y-4 mt-4">
      <!-- Sort Options -->
      <div class="form-control">
        <div class="label">
          <span class="label-text font-medium">{t(m.common_sortBy)}</span>
        </div>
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
                 focus:outline-none focus:border-primary
                 focus-within:outline-none focus-within:border-accent
                 transition-all duration-200"
          value={searchStore.filters.album || ''}
          onchange={handleAlbumChange}
          disabled={searchStore.loading}
        >
          <option value="">{t(m.albums_all)}</option>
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
          <div class="flex flex-wrap gap-2" role="group" aria-label={t(m.search_filterByTag)}>
            {#each tagsStore.tags as tagObj (tagObj.tag)}
              {@const isSelected = (searchStore.filters.tags || []).includes(tagObj.tag)}
              <button
                type="button"
                class="badge badge-lg cursor-pointer transition-all"
                class:badge-primary={isSelected}
                class:badge-outline={!isSelected}
                class:hover:badge-primary={!isSelected}
                style={tagObj.color && isSelected
                  ? `background-color: ${tagObj.color}; border-color: ${tagObj.color};`
                  : tagObj.color && !isSelected
                    ? `border-color: ${tagObj.color}; color: ${tagObj.color};`
                    : ''}
                onclick={() => handleTagClick(tagObj.tag)}
                disabled={searchStore.loading}
                aria-pressed={isSelected}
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
        <div class="label">
          <span class="label-text font-medium">
            <Calendar class="w-4 h-4 inline mr-1" />
            Date Range
          </span>
        </div>
        <div class="space-y-2">
          <input
            type="date"
            class="input input-bordered input-sm w-full
                   focus:outline-none focus:border-primary
                   focus-within:outline-none focus-within:border-accent
                   transition-all duration-200"
            value={searchStore.filters.dateFrom || ''}
            onchange={handleDateFromChange}
            placeholder="From"
            aria-label={t(m.search_filterFromDate)}
          />
          <input
            type="date"
            class="input input-bordered input-sm w-full
                   focus:outline-none focus:border-primary
                   focus-within:outline-none focus-within:border-accent
                   transition-all duration-200"
            value={searchStore.filters.dateTo || ''}
            onchange={handleDateToChange}
            placeholder="To"
            aria-label={t(m.search_filterToDate)}
          />
        </div>
      </div>

      <!-- Action Buttons -->
      {#if onApply || onClear}
        <div class="divider my-2"></div>
        <div class="flex gap-2">
          {#if onApply}
            <button
              class="btn btn-primary btn-md flex-1 gap-2"
              onclick={onApply}
              disabled={searchStore.loading}
            >
              <Check class="w-4 h-4" />
              Apply Filters
            </button>
          {/if}
          {#if onClear}
            <button
              class="btn btn-warning btn-md flex-1 gap-2"
              onclick={onClear}
              disabled={searchStore.loading}
            >
              <X class="w-4 h-4" />
              Clear
            </button>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
