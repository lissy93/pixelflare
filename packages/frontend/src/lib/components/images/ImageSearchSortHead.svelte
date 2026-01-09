<script lang="ts">
  import {
    Search,
    X,
    CalendarArrowUp,
    ArrowBigUp,
    LayoutGrid,
    Table,
    Tag,
    ChevronDown,
  } from 'lucide-svelte';
  import type { TagResource } from '$shared/types';

  import type { AlbumResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  /* eslint-disable prefer-const */
  let {
    searchQuery = $bindable(''),
    searchMode = $bindable(false),
    sortMode = $bindable<'recent' | 'top'>('recent'),
    viewMode = $bindable<'grid' | 'table'>('grid'),
    selectedTags = $bindable<string[]>([]),
    selectedAlbum = $bindable(''),
    searching = false,
    availableTags = [],
    availableAlbums = [],
    onSearch,
    onClearSearch,
    onAlbumChange,
    showSortControls = true,
    showViewControls = true,
    showTagFilter = true,
    showAlbumFilter = false,
  }: {
    searchQuery?: string;
    searchMode?: boolean;
    searching?: boolean;
    sortMode?: 'recent' | 'top';
    viewMode?: 'grid' | 'table';
    selectedTags?: string[];
    selectedAlbum?: string;
    availableTags?: TagResource[];
    availableAlbums?: AlbumResource[];
    onSearch?: () => void;
    onClearSearch?: () => void;
    onAlbumChange?: (albumSlug: string) => void;
    showSortControls?: boolean;
    showViewControls?: boolean;
    showTagFilter?: boolean;
    showAlbumFilter?: boolean;
  } = $props();
  /* eslint-enable prefer-const */

  let tagDropdownRef = $state<HTMLDetailsElement | null>(null);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      onSearch?.();
    }
  }

  function toggleTag(tag: string) {
    if (selectedTags.includes(tag)) {
      selectedTags = selectedTags.filter((t) => t !== tag);
    } else {
      selectedTags = [...selectedTags, tag];
    }
  }

  function clearAllTags() {
    selectedTags = [];
  }

  function handleClickOutside(event: MouseEvent) {
    if (tagDropdownRef && !tagDropdownRef.contains(event.target as Node)) {
      tagDropdownRef.open = false;
    }
  }

  $effect(() => {
    if (tagDropdownRef) {
      document.addEventListener('click', handleClickOutside);
      return () => {
        document.removeEventListener('click', handleClickOutside);
      };
    }
  });
</script>

<div class="flex flex-col md:flex-row justify-between gap-3">
  <!-- Search Bar and Filters -->
  <div class="flex gap-2 items-center flex-1 max-w-2xl flex-wrap">
    <div class="relative flex-1 min-w-48">
      <input
        type="text"
        placeholder={t(m.images_search_placeholder)}
        class="input input-sm input-bordered w-full pr-10"
        bind:value={searchQuery}
        onkeydown={handleKeydown}
        disabled={searching}
      />
      {#if searching}
        <span class="loading loading-spinner loading-sm absolute right-3 top-1/2 -translate-y-1/2"
        ></span>
      {:else}
        <button
          class="btn btn-ghost btn-sm btn-circle absolute right-1 top-1/2 -translate-y-1/2"
          onclick={onSearch}
          disabled={!searchQuery.trim()}
          aria-label={t(m.images_search)}
        >
          <Search class="w-4 h-4" />
        </button>
      {/if}
    </div>

    <!-- Album Filter Dropdown -->
    {#if showAlbumFilter && availableAlbums.length > 0}
      <select
        bind:value={selectedAlbum}
        onchange={(e) => onAlbumChange?.(e.currentTarget.value)}
        class="select select-sm select-bordered"
      >
        <option value="">{t(m.albums_all)}</option>
        {#each availableAlbums as album}
          <option value={album.album}>{album.title}</option>
        {/each}
      </select>
    {/if}

    <!-- Tag Filter Dropdown -->
    {#if showTagFilter && availableTags.length > 0}
      <details class="dropdown dropdown-end" bind:this={tagDropdownRef}>
        <summary
          class="btn btn-sm btn-soft gap-2 {selectedTags.length > 0
            ? 'btn-primary'
            : ''} tooltip tooltip-bottom"
          data-tip={selectedTags.length > 0
            ? `Filtering by ${selectedTags.length} tag${selectedTags.length === 1 ? '' : 's'}`
            : 'Filter by tags'}
          aria-label={selectedTags.length > 0
            ? `Filtering by ${selectedTags.length} tags`
            : 'Filter by tags'}
        >
          <Tag class="w-4 h-4" />
          {#if selectedTags.length > 0}
            ({selectedTags.length})
          {/if}
          <ChevronDown class="w-3 h-3" />
        </summary>
        <div
          class="dropdown-content menu bg-base-200 rounded-box z-[1] w-64 p-2 shadow-lg mt-2 max-h-80 overflow-y-auto flex-nowrap"
        >
          <div
            class="sticky top-0 bg-base-200 pb-2 mb-2 border-b border-base-300 flex justify-between items-center"
          >
            <span class="text-xs font-semibold opacity-60">{t(m.images_filter)}</span>
            {#if selectedTags.length > 0}
              <button class="btn btn-ghost btn-xs" onclick={clearAllTags}
                >{t(m.common_clearAll)}</button
              >
            {/if}
          </div>
          {#each availableTags as tag}
            <li>
              <label class="label cursor-pointer justify-start gap-3 py-2">
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm checkbox-primary"
                  checked={selectedTags.includes(tag.tag)}
                  onchange={() => toggleTag(tag.tag)}
                />
                <span class="flex-1 flex items-center gap-2">
                  <span
                    class="badge badge-sm"
                    style={tag.color
                      ? `background-color: ${tag.color}20; border-color: ${tag.color}; color: ${tag.color}`
                      : ''}
                  >
                    #{tag.tag}
                  </span>
                  {#if tag.description}
                    <span class="text-xs opacity-60 truncate">{tag.description}</span>
                  {/if}
                </span>
              </label>
            </li>
          {/each}
        </div>
      </details>
    {/if}

    {#if searchMode}
      <button class="btn btn-sm btn-ghost gap-2" onclick={onClearSearch}>
        <X class="w-4 h-4" />
        Clear
      </button>
    {/if}
  </div>

  <!-- View Controls -->
  <div class="flex justify-end gap-2">
    {#if showSortControls}
      <div class="join">
        <button
          class="btn btn-sm btn-soft join-item {sortMode === 'recent' ? 'btn-primary' : ''}"
          onclick={() => (sortMode = 'recent')}
          aria-label={t(m.images_sort_newest)}
        >
          {t(m.images_sort_newest)}
          <CalendarArrowUp class="w-4 h-4" />
        </button>
        <button
          class="btn btn-sm btn-soft join-item {sortMode === 'top' ? 'btn-primary' : ''}"
          onclick={() => (sortMode = 'top')}
        >
          Top <ArrowBigUp class="w-4 h-4" />
        </button>
      </div>
    {/if}

    {#if showViewControls}
      <div class="join">
        <button
          class="btn btn-sm btn-soft join-item {viewMode === 'grid' ? 'btn-primary' : ''}"
          onclick={() => (viewMode = 'grid')}
        >
          Grid <LayoutGrid class="w-4 h-4" />
        </button>
        <button
          class="btn btn-sm btn-soft join-item {viewMode === 'table' ? 'btn-primary' : ''}"
          onclick={() => (viewMode = 'table')}
        >
          Details <Table class="w-4 h-4" />
        </button>
      </div>
    {/if}
  </div>
</div>
