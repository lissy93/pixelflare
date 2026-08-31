<script lang="ts">
  import { onMount } from 'svelte';
  import { Maximize2, Grid } from '@lucide/svelte';
  import OptionButton from './OptionButton.svelte';
  import {
    getImageViewMode,
    setImageViewMode,
    loadImageViewModeFromApi,
    type ViewMode,
  } from '$lib/utils/userSettings';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  let viewMode = $state<ViewMode>(getImageViewMode() || 'regular');

  onMount(async () => {
    try {
      viewMode = await loadImageViewModeFromApi();
    } catch (err) {
      handleWarn(err, { operation: 'Load view mode', component: 'ImageViewSettings' });
    }
  });

  function handleViewModeChange(mode: ViewMode) {
    viewMode = mode;
    setImageViewMode(mode);
  }
</script>

<div>
  <div class="flex items-center gap-2 mb-1">
    <div
      class="transition-all duration-300 {viewMode === 'expanded' ? 'scale-110 text-primary' : ''}"
    >
      <Maximize2 class="w-4 h-4" />
    </div>
    <h3 class="font-medium">{t(m.settings_image_view_mode_title)}</h3>
  </div>
  <p class="text-xs opacity-60 mb-4">{t(m.settings_image_view_mode_description)}</p>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <OptionButton
      label={t(m.settings_image_view_regular)}
      description={t(m.settings_image_view_regular_description)}
      icon={Grid}
      isActive={viewMode === 'regular'}
      onClick={() => handleViewModeChange('regular')}
    />
    <OptionButton
      label={t(m.settings_image_view_expanded)}
      description={t(m.settings_image_view_expanded_description)}
      icon={Maximize2}
      isActive={viewMode === 'expanded'}
      onClick={() => handleViewModeChange('expanded')}
    />
  </div>
</div>
