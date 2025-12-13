<script lang="ts">
  import { onMount } from 'svelte';
  import { Maximize2, Grid } from 'lucide-svelte';
  import OptionButton from './OptionButton.svelte';
  import {
    getImageViewMode,
    setImageViewMode,
    loadImageViewModeFromApi,
    type ViewMode,
  } from '$lib/utils/userSettings';
  import { logger } from '$lib/utils/logger';

  let viewMode = $state<ViewMode>(getImageViewMode() || 'regular');

  onMount(async () => {
    try {
      viewMode = await loadImageViewModeFromApi();
    } catch (err) {
      logger.warn('Failed to load view mode from API', { error: err });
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
