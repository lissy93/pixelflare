<script lang="ts">
  import { Search, LoaderCircle } from '@lucide/svelte';
  import { searchStore } from '$lib/stores/search.svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    placeholder?: string;
    autofocus?: boolean;
    value?: string;
    onInput?: (query: string) => void;
    onSubmit?: (query: string) => void;
    onClear?: () => void;
  }

  const {
    placeholder = 'Search images...',
    autofocus = false,
    value = '',
    onInput,
    onSubmit,
    onClear,
  }: Props = $props();

  let inputValue = $state('');
  let inputElement: HTMLInputElement;

  $effect(() => {
    inputValue = value;
  });

  function handleInput(e: Event) {
    const target = e.target as HTMLInputElement;
    inputValue = target.value;
    onInput?.(inputValue);
  }

  function handleSubmit(e: Event) {
    e.preventDefault();
    onSubmit?.(inputValue.trim());
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      inputValue = '';
      (e.target as HTMLInputElement).blur();
      onClear?.();
    }
  }

  function _clearInput() {
    inputValue = '';
    onClear?.();
    inputElement?.focus();
  }
</script>

<form onsubmit={handleSubmit} class="relative" role="search">
  <div class="relative">
    <!-- Search icon or loading spinner -->
    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
      {#if searchStore.loading}
        <LoaderCircle class="w-5 h-5 opacity-50 animate-spin" aria-hidden="true" />
      {:else}
        <Search class="w-5 h-5 opacity-50" aria-hidden="true" />
      {/if}
    </div>
    <!-- svelte-ignore a11y_autofocus -->
    <input
      bind:this={inputElement}
      type="search"
      class="input input-lg w-full px-10 transition-all duration-100 focus:outline-none focus:border-primary focus:border-2"
      {placeholder}
      value={inputValue}
      oninput={handleInput}
      onkeydown={handleKeydown}
      {autofocus}
      aria-label={t(m.search_searchImages)}
    />
  </div>

  <!-- Screen reader status -->
  <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
    {#if searchStore.loading}
      Searching...
    {:else if searchStore.results.length > 0}
      Found {searchStore.results.length} result{searchStore.results.length === 1 ? '' : 's'}
    {:else if searchStore.query}
      No results found
    {/if}
  </div>
</form>
