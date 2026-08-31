<script lang="ts">
  import { onMount } from 'svelte';
  import { Clock, X, Trash2 } from '@lucide/svelte';
  import { getRecentSearches, clearRecentSearches, removeRecentSearch } from '$lib/utils/search';
  import type { RecentSearch } from '$lib/utils/search';
  import { t, m } from '$lib/utils/language';

  interface Props {
    onSelectSearch: (query: string) => void;
  }

  const { onSelectSearch }: Props = $props();

  let recentSearches = $state<RecentSearch[]>([]);

  onMount(() => {
    recentSearches = getRecentSearches();
  });

  function handleSelectSearch(query: string) {
    onSelectSearch(query);
  }

  function handleRemoveSearch(query: string, e: Event) {
    e.stopPropagation();
    removeRecentSearch(query);
    recentSearches = getRecentSearches();
  }

  function handleClearAll() {
    clearRecentSearches();
    recentSearches = [];
  }
</script>

{#if recentSearches.length > 0}
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <div class="flex items-center justify-between mb-3">
        <h3 class="card-title text-lg">
          <Clock class="w-5 h-5" />
          Recent Searches
        </h3>
        <button class="btn btn-ghost btn-sm gap-2" onclick={handleClearAll}>
          <Trash2 class="w-4 h-4" />
          Clear All
        </button>
      </div>

      <div class="flex flex-wrap gap-2">
        {#each recentSearches as search (search.query)}
          <div class="badge badge-lg gap-2 hover:badge-primary transition-all group">
            <button
              type="button"
              class="cursor-pointer"
              onclick={() => handleSelectSearch(search.query)}
            >
              {search.query}
            </button>
            <button
              type="button"
              class="opacity-0 group-hover:opacity-100 transition-opacity"
              onclick={(e) => handleRemoveSearch(search.query, e)}
              aria-label={t(m.recent_removeSearch)}
            >
              <X class="w-3 h-3" />
            </button>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}
