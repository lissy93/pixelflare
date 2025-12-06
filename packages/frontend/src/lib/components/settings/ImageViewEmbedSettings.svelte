<script lang="ts">
  import { Maximize2, Grid, Link2, Globe } from 'lucide-svelte';
  import OptionButton from './OptionButton.svelte';
  import ToggleSetting from './ToggleSetting.svelte';
  import { getImageViewMode, setImageViewMode, type ViewMode } from '$lib/utils/userSettings';
  import { getEmbedPreferences, setEmbedPreferences } from '$lib/stores/embedPreferences';

  let viewMode = $state<ViewMode>(getImageViewMode() || 'regular');
  let embedPrefs = $state(getEmbedPreferences());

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
</script>

<div class="space-y-6">
  <!-- View Mode -->
  <div>
    <h3 class="text-sm font-medium opacity-70 mb-3">Image View Mode</h3>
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
    <h3 class="text-sm font-medium opacity-70 mb-3">Embed URL Format</h3>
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
  <div class="card bg-base-200">
    <div class="card-body p-0">
      <div class="flex items-center gap-3">
        <div class="flex-shrink-0 opacity-70">
          <Globe class="w-5 h-5" aria-hidden="true" />
        </div>
        <div class="flex-1">
          <ToggleSetting
            title="Use Custom Domain"
            description="Prefer custom domain in embed codes when available"
            checked={embedPrefs.useCustomDomain}
            onToggle={handleCustomDomainToggle}
          />
        </div>
      </div>
    </div>
  </div>
</div>
