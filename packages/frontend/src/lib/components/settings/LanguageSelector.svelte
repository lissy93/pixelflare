<script lang="ts">
  import { Globe } from '@lucide/svelte';
  import OptionButton from './OptionButton.svelte';
  import {
    getAllLanguages,
    languageStore,
    getFlagUrl,
    type Locale,
  } from '$lib/stores/ui-state/language.svelte';
  import { switchLanguage } from '$lib/utils/language';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';

  const languages = getAllLanguages();

  // Track which flags have failed to load
  let failedFlags = $state<Set<string>>(new Set());

  function handleFlagError(code: string) {
    failedFlags.add(code);
    failedFlags = failedFlags; // Trigger reactivity
  }

  function handleLanguageChange(code: string) {
    const locale = code as Locale;
    switchLanguage(locale); // Update localStorage immediately
    settingsStore.updateLanguage(locale); // Save to API (debounced)
  }
</script>

<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
  {#each languages as language}
    <OptionButton
      label={language.localName}
      description={language.name}
      isActive={languageStore.currentLocale === language.code}
      onClick={() => handleLanguageChange(language.code)}
    >
      {#snippet icon()}
        {#if !failedFlags.has(language.code)}
          <img
            src={getFlagUrl(language.code, 40)}
            alt={language.flag}
            class="h-5 w-5 rounded object-cover"
            onerror={() => handleFlagError(language.code)}
          />
        {:else}
          <Globe class="h-5 w-5" />
        {/if}
      {/snippet}
    </OptionButton>
  {/each}
</div>
