<script lang="ts">
  import { onMount } from 'svelte';
  import { Maximize2, Grid, Link2, Globe, Code } from 'lucide-svelte';
  import OptionButton from './OptionButton.svelte';
  import {
    getImageViewMode,
    setImageViewMode,
    loadImageViewModeFromApi,
    type ViewMode,
  } from '$lib/utils/userSettings';
  import {
    getEmbedPreferences,
    setEmbedPreferences,
    getEnabledEmbedFormats,
    setEnabledEmbedFormats,
    loadEmbedPreferencesFromApi,
  } from '$lib/stores/embedPreferences';
  import { EMBED_FORMATS } from '$lib/utils/embedCodes';
  import { logger } from '$lib/utils/logger';

  let viewMode = $state<ViewMode>(getImageViewMode() || 'regular');
  let embedPrefs = $state(getEmbedPreferences());
  let enabledFormats = $state<Set<string>>(new Set(getEnabledEmbedFormats()));

  onMount(async () => {
    // Load preferences from API on mount
    try {
      viewMode = await loadImageViewModeFromApi();
      embedPrefs = await loadEmbedPreferencesFromApi();
      enabledFormats = new Set(getEnabledEmbedFormats());
    } catch (err) {
      logger.warn('Failed to load preferences from API', { error: err });
    }
  });

  function handleViewModeChange(mode: ViewMode) {
    viewMode = mode;
    setImageViewMode(mode);
  }

  function handleUrlFormatChange(format: 'full' | 'short') {
    embedPrefs = { ...embedPrefs, urlFormat: format };
    setEmbedPreferences({ urlFormat: format });
  }

  function handleCustomDomainToggle() {
    const newValue = !embedPrefs.useCustomDomain;
    embedPrefs = { ...embedPrefs, useCustomDomain: newValue };
    setEmbedPreferences({ useCustomDomain: newValue });
  }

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

<div class="space-y-8">
  <!-- View Mode -->
  <div>
    <div class="flex items-center gap-2 mb-1">
      <div
        class="transition-all duration-300 {viewMode === 'expanded'
          ? 'scale-110 text-primary'
          : ''}"
      >
        <Maximize2 class="w-4 h-4" />
      </div>
      <h3 class="font-medium">Image View Mode</h3>
    </div>
    <p class="text-xs opacity-60 mb-4">Default layout when viewing images in detail</p>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <OptionButton
        label="Regular"
        description="Side-by-side layout"
        icon={Grid}
        isActive={viewMode === 'regular'}
        onClick={() => handleViewModeChange('regular')}
      />
      <OptionButton
        label="Expanded"
        description="Full-width image display"
        icon={Maximize2}
        isActive={viewMode === 'expanded'}
        onClick={() => handleViewModeChange('expanded')}
      />
    </div>
  </div>

  <!-- Embed URL Format -->
  <div>
    <div class="flex items-center gap-2 mb-1">
      <div
        class="transition-all duration-300 {embedPrefs.urlFormat === 'short'
          ? 'scale-110 -rotate-12 text-primary'
          : ''}"
      >
        <Link2 class="w-4 h-4" />
      </div>
      <h3 class="text-sm font-medium">Embed URL Format</h3>
    </div>
    <p class="text-xs opacity-60 mb-4">Preferred URL structure for generated embed codes</p>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <OptionButton
        label="Full Path"
        description="/owner/album/filename"
        icon={Link2}
        isActive={embedPrefs.urlFormat === 'full'}
        onClick={() => handleUrlFormatChange('full')}
      />
      <OptionButton
        label="Short ID"
        description="/i/image-id"
        icon={Link2}
        isActive={embedPrefs.urlFormat === 'short'}
        onClick={() => handleUrlFormatChange('short')}
      />
    </div>
  </div>

  <!-- Use Custom Domain -->
  <div>
    <div class="flex items-center gap-2 mb-1">
      <div
        class="transition-all duration-300 {embedPrefs.useCustomDomain
          ? 'scale-110 rotate-12 text-primary'
          : ''}"
      >
        <Globe class="w-4 h-4" />
      </div>
      <h3 class="font-medium">Custom Domain Preference</h3>
    </div>
    <p class="text-xs opacity-60 mb-4">Use your custom domain in embed codes when available</p>
    <label
      class="group flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer
             transition-all duration-300
             {embedPrefs.useCustomDomain
        ? 'bg-primary/5 border-primary/30 shadow-sm scale-[1.01]'
        : 'bg-base-100 border-base-300'}
             hover:border-primary/50 hover:shadow-md hover:scale-[1.01]"
    >
      <input
        type="checkbox"
        class="toggle toggle-primary shrink-0 transition-all duration-300
               {embedPrefs.useCustomDomain ? 'scale-110' : ''}
               group-hover:scale-105"
        checked={embedPrefs.useCustomDomain}
        onchange={handleCustomDomainToggle}
        aria-label="Use custom domain in embed codes when available"
      />
      <div class="flex-1 min-w-0">
        <div
          class="text-sm font-semibold mb-1 transition-all duration-300
                 {embedPrefs.useCustomDomain ? 'text-primary scale-[1.02]' : 'text-base-content'}"
        >
          Use Custom Domain
        </div>
        <div
          class="text-xs leading-relaxed transition-colors duration-200
                 {embedPrefs.useCustomDomain ? 'text-base-content/70' : 'text-base-content/60'}"
        >
          Prefer custom domain in embed codes when available
        </div>
      </div>
    </label>
  </div>

  <!-- Embed Formats -->
  <div>
    <div class="flex items-center gap-2 mb-1">
      <Code class="w-4 h-4" />
      <h3 class="font-medium">Enabled Embed Formats</h3>
    </div>
    <p class="text-xs opacity-60 mb-4">
      Choose which format(s) you will show for generating image embed codes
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
                  title="This format is always enabled"
                >
                  Required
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
</div>
