<script lang="ts">
  import { Languages, Globe } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { browser } from '$app/environment';
  import {
    getAllLanguages,
    languageStore,
    getFlagUrl,
    type Locale,
  } from '$lib/stores/ui-state/language.svelte';
  import { switchLanguage, t, m } from '$lib/utils/language';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';

  let dropdownOpen = $state(false);
  let dropdownRef: HTMLDetailsElement | undefined = $state();
  let failedFlags = $state<Set<string>>(new Set());
  let isClosing = $state(false);
  let hasBeenOpened = $state(false);

  const languages = getAllLanguages();

  $effect(() => {
    if (dropdownOpen && !hasBeenOpened) {
      hasBeenOpened = true;
    }
  });

  function handleLanguageChange(code: string) {
    const locale = code as Locale;
    switchLanguage(locale);
    settingsStore.updateLanguage(locale);
    closeDropdown();
  }

  function handleFlagError(code: string) {
    failedFlags.add(code);
    failedFlags = failedFlags;
  }

  function closeDropdown() {
    isClosing = true;
    setTimeout(() => {
      dropdownOpen = false;
      isClosing = false;
    }, 150);
  }

  function handleClickOutside(event: MouseEvent) {
    if (dropdownRef && !dropdownRef.contains(event.target as Node)) {
      closeDropdown();
    }
  }

  $effect(() => {
    if (browser && dropdownOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  });
</script>

<details bind:this={dropdownRef} bind:open={dropdownOpen} class="dropdown">
  <summary class="list-none opacity-75 hover:opacity-100 transition-opacity">
    <button
      class="btn btn-ghost btn-circle btn-sm"
      onclick={(e) => {
        e.preventDefault();
        dropdownOpen = !dropdownOpen;
      }}
      use:tooltip={{
        text: t(m.settings_changeLanguage),
        delay: 600,
        position: 'left',
        size: 'mini',
      }}
      aria-label={t(m.settings_changeLanguage)}
    >
      <Languages class="w-4 h-4" />
    </button>
  </summary>

  {#if hasBeenOpened}
    <div
      class="dropdown-content menu bg-base-100 rounded-box z-10 w-56 p-2 shadow-lg mt-2 border border-base-300 language-dropdown"
      class:closing={isClosing}
    >
      {#each languages as language (language.code)}
        {@const isActive = languageStore.currentLocale === language.code}
        <button
          type="button"
          onclick={() => handleLanguageChange(language.code)}
          class="flex items-center gap-2 px-2 py-1 rounded-lg transition-colors cursor-pointer {isActive
            ? 'bg-primary/10 hover:bg-primary/20'
            : 'hover:bg-base-300'}"
        >
          {#if !failedFlags.has(language.code)}
            <img
              src={getFlagUrl(language.code, 40)}
              alt={language.flag}
              class="h-4 w-4 rounded object-cover flex-shrink-0"
              onerror={() => handleFlagError(language.code)}
            />
          {:else}
            <Globe class="h-4 w-4 flex-shrink-0 opacity-70" />
          {/if}
          <span class="text-sm truncate flex-1 text-left {isActive ? 'font-bold ' : ''}"
            >{language.localName}</span
          >
        </button>
      {/each}
    </div>
  {/if}
</details>

<style>
  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes slideUp {
    from {
      opacity: 1;
      transform: translateY(0);
    }
    to {
      opacity: 0;
      transform: translateY(-8px);
    }
  }

  details[open] .language-dropdown:not(.closing) {
    animation: slideDown 150ms ease-out;
  }

  .language-dropdown.closing {
    animation: slideUp 150ms ease-in;
  }
</style>
