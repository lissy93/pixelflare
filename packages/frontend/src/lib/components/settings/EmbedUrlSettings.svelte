<script lang="ts">
  import { onMount } from 'svelte';
  import { Link2, Globe } from '@lucide/svelte';
  import OptionButton from './OptionButton.svelte';
  import {
    getEmbedPreferences,
    setEmbedPreferences,
    loadEmbedPreferencesFromApi,
  } from '$lib/stores/ui-state/embedPreferences';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  let embedPrefs = $state(getEmbedPreferences());

  onMount(async () => {
    try {
      embedPrefs = await loadEmbedPreferencesFromApi();
    } catch (err) {
      handleWarn(err, { operation: 'Load embed preferences', component: 'EmbedUrlSettings' });
    }
  });

  function handleUrlFormatChange(format: 'full' | 'short') {
    embedPrefs = { ...embedPrefs, urlFormat: format };
    setEmbedPreferences({ urlFormat: format });
  }

  function handleCustomDomainToggle() {
    const newValue = !embedPrefs.useCustomDomain;
    embedPrefs = { ...embedPrefs, useCustomDomain: newValue };
    setEmbedPreferences({ useCustomDomain: newValue });
  }
</script>

<div class="space-y-8">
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
      <h3 class="text-sm font-medium">{t(m.settings_embed_url_format_title)}</h3>
    </div>
    <p class="text-xs opacity-60 mb-4">{t(m.settings_embed_url_format_description)}</p>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <OptionButton
        label={t(m.settings_embed_url_full_path)}
        description={t(m.settings_embed_url_full_path_description)}
        icon={Link2}
        isActive={embedPrefs.urlFormat === 'full'}
        onClick={() => handleUrlFormatChange('full')}
      />
      <OptionButton
        label={t(m.settings_embed_url_short_id)}
        description={t(m.settings_embed_url_short_id_description)}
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
      <h3 class="font-medium">{t(m.settings_embed_custom_domain_title)}</h3>
    </div>
    <p class="text-xs opacity-60 mb-4">{t(m.settings_embed_custom_domain_description)}</p>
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
        aria-label={t(m.settings_embed_custom_domain_description)}
      />
      <div class="flex-1 min-w-0">
        <div
          class="text-sm font-semibold mb-1 transition-all duration-300
                 {embedPrefs.useCustomDomain ? 'text-primary scale-[1.02]' : 'text-base-content'}"
        >
          {t(m.settings_embed_use_custom_domain)}
        </div>
        <div
          class="text-xs leading-relaxed transition-colors duration-200
                 {embedPrefs.useCustomDomain ? 'text-base-content/70' : 'text-base-content/60'}"
        >
          {t(m.settings_embed_prefer_custom_domain)}
        </div>
      </div>
    </label>
  </div>
</div>
