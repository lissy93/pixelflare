<script lang="ts">
  import { Search, ChevronRight } from '@lucide/svelte';
  import { SETTINGS_ROUTES } from '$lib/config/settings-routes';
  import { goto } from '$app/navigation';
  import type { SettingsRoute, SettingsSubsection } from '$lib/config/settings-routes';
  import { t, m } from '$lib/utils/language';

  interface SearchResult {
    route: SettingsRoute;
    subsection?: SettingsSubsection;
    matchScore: number;
  }

  let searchQuery = $state('');
  let results = $state<SearchResult[]>([]);
  let showDropdown = $state(false);
  let selectedIndex = $state(0);
  let inputElement: HTMLInputElement;

  function searchSettings(query: string): SearchResult[] {
    if (!query.trim()) return [];

    const lowerQuery = query.toLowerCase().trim();
    const searchResults: SearchResult[] = [];

    for (const route of SETTINGS_ROUTES) {
      const routeTitle = route.titleKey().toLowerCase();
      const routeDesc = route.descriptionKey().toLowerCase();

      let routeScore = 0;
      if (routeTitle.includes(lowerQuery)) routeScore = 100;
      else if (routeDesc.includes(lowerQuery)) routeScore = 50;

      if (routeScore > 0) {
        searchResults.push({ route, matchScore: routeScore });
      }

      if (route.subsections) {
        for (const subsection of route.subsections) {
          const subsectionTitle = subsection.titleKey().toLowerCase();
          const subsectionDesc = subsection.descriptionKey?.()?.toLowerCase() || '';
          const keywords = subsection.keywords.join(' ').toLowerCase();

          let score = 0;
          if (subsectionTitle === lowerQuery) score = 200;
          else if (subsectionTitle.includes(lowerQuery)) score = 150;
          else if (keywords.split(' ').includes(lowerQuery)) score = 120;
          else if (keywords.includes(lowerQuery)) score = 80;
          else if (subsectionDesc.includes(lowerQuery)) score = 60;

          if (score > 0) {
            searchResults.push({ route, subsection, matchScore: score });
          }
        }
      }
    }

    return searchResults.sort((a, b) => b.matchScore - a.matchScore).slice(0, 8);
  }

  function handleInput() {
    results = searchSettings(searchQuery);
    showDropdown = results.length > 0;
    selectedIndex = 0;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!showDropdown) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, results.length - 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (results[selectedIndex]) {
        navigateToResult(results[selectedIndex]);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeDropdown();
    }
  }

  function navigateToResult(result: SearchResult) {
    const url = result.subsection
      ? `${result.route.href}#${result.subsection.id}`
      : result.route.href;

    goto(url);
    closeDropdown();
    searchQuery = '';
  }

  function closeDropdown() {
    showDropdown = false;
    inputElement?.blur();
  }

  function handleClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.settings-search')) {
      closeDropdown();
    }
  }

  $effect(() => {
    if (showDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  });
</script>

<div class="settings-search relative w-full max-w-md">
  <div class="relative">
    <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 opacity-50 z-2" />
    <input
      bind:this={inputElement}
      bind:value={searchQuery}
      oninput={handleInput}
      onkeydown={handleKeydown}
      type="text"
      placeholder={t(m.settings_searchSettingsPlaceholder)}
      class="input input-bordered w-full pl-10 pr-4"
      aria-label={t(m.settings_searchSettings)}
      aria-autocomplete="list"
      aria-controls="search-results"
      aria-expanded={showDropdown}
      role="combobox"
    />
  </div>

  {#if showDropdown}
    <div
      id="search-results"
      class="absolute top-full mt-2 w-full bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-96 overflow-y-auto overflow-x-hidden z-50"
      role="listbox"
    >
      {#each results as result, index (result.subsection ? `${result.route.href}#${result.subsection.id}` : result.route.href)}
        {@const Icon = result.route.icon}
        <button
          type="button"
          class="w-full text-left px-4 py-3 hover:bg-base-200 flex items-center gap-3 transition-colors border-b border-base-300 last:border-b-0"
          class:bg-base-200={index === selectedIndex}
          onclick={() => navigateToResult(result)}
          role="option"
          aria-selected={index === selectedIndex}
        >
          <div
            class="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"
          >
            <Icon class="w-4 h-4 text-primary" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 text-sm">
              <span class="opacity-70">{result.route.titleKey()}</span>
              {#if result.subsection}
                <ChevronRight class="w-3 h-3 opacity-50" />
                <span class="font-medium">{result.subsection.titleKey()}</span>
              {:else}
                <span class="font-medium">Overview</span>
              {/if}
            </div>
            {#if result.subsection?.descriptionKey}
              <p class="text-xs opacity-60 truncate mt-1">
                {result.subsection.descriptionKey()}
              </p>
            {/if}
          </div>
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .settings-search {
    position: relative;
  }
</style>
