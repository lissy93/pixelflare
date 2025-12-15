<script lang="ts">
  import { onMount } from 'svelte';
  import { Code } from 'lucide-svelte';
  import {
    getEnabledEmbedFormats,
    setEnabledEmbedFormats,
    loadEmbedPreferencesFromApi,
  } from '$lib/stores/embedPreferences';
  import { EMBED_FORMATS } from '$lib/utils/embedCodes';
  import { logger } from '$lib/utils/logger';
  import { t, m } from '$lib/utils/language';

  let enabledFormats = $state<Set<string>>(new Set(getEnabledEmbedFormats()));

  onMount(async () => {
    try {
      await loadEmbedPreferencesFromApi();
      enabledFormats = new Set(getEnabledEmbedFormats());
    } catch (err) {
      logger.warn('Failed to load embed formats from API', { error: err });
    }
  });

  function toggleFormat(formatValue: string) {
    const newSet = new Set(enabledFormats);
    if (newSet.has(formatValue)) {
      newSet.delete(formatValue);
    } else {
      newSet.add(formatValue);
    }
    enabledFormats = newSet;
    setEnabledEmbedFormats(Array.from(newSet));
  }
</script>

<div>
  <div class="flex items-center gap-2 mb-1">
    <Code class="w-4 h-4" />
    <h3 class="font-medium">{t(m.settings_embed_formats_title)}</h3>
  </div>
  <p class="text-xs opacity-60 mb-4">
    {t(m.settings_embed_formats_description)}
  </p>
  <div class="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3">
    {#each EMBED_FORMATS as format}
      {@const isEnabled = format.alwaysEnabled || enabledFormats.has(format.value)}
      {@const isDisabled = format.alwaysEnabled}
      <label
        class="group relative flex items-start gap-3 p-4 rounded-xl border-2 transition-all duration-200
               {isEnabled
          ? 'bg-primary/5 border-primary/30 shadow-sm'
          : 'bg-base-100 border-base-300'}
               {!isDisabled && 'cursor-pointer hover:border-primary/50 hover:shadow-md'}
               {isDisabled && 'cursor-not-allowed'}"
      >
        <input
          type="checkbox"
          class="checkbox checkbox-sm checkbox-primary mt-0.5 shrink-0 transition-transform duration-200
                 {isEnabled && 'scale-110'}
                 group-hover:scale-110"
          checked={isEnabled}
          disabled={isDisabled}
          onchange={() => toggleFormat(format.value)}
          aria-label={`${format.label} - ${format.description}`}
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-1">
            <div
              class="text-sm font-semibold transition-colors duration-200
                     {isEnabled ? 'text-primary' : 'text-base-content'}"
            >
              {format.label}
            </div>
            {#if isDisabled}
              <span
                class="badge badge-xs badge-ghost opacity-60 transition-opacity duration-200"
                title={t(m.settings_embed_formats_required)}
              >
                {t(m.settings_embed_formats_required)}
              </span>
            {/if}
          </div>
          <div
            class="text-xs leading-relaxed transition-colors duration-200
                   {isEnabled ? 'text-base-content/70' : 'text-base-content/60'}"
          >
            {format.description}
          </div>
        </div>
      </label>
    {/each}
  </div>
</div>
