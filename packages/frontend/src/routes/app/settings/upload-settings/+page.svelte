<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { CircleCheckBig, RotateCcw, UserCheck } from 'lucide-svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsSelect from '$lib/components/settings/SettingsSelect.svelte';
  import { listAlbums } from '$lib/api/client';
  import {
    LICENSES,
    EXPIRATION_OPTIONS,
    type LicenseKey,
    type ExpirationKey,
  } from '@pixflare/config';
  import { VISIBILITY_OPTIONS, type VisibilityKey } from '$lib/constants/visibility';
  import {
    getUploadDefaults,
    setUploadDefaults,
    clearUploadDefaults,
  } from '$lib/utils/userSettings';
  import { settingsStore } from '$lib/stores/settings.svelte';
  import toast from '$lib/components/ui/Toast';

  let licenseValue = $state<LicenseKey>('none');
  let albumValue = $state('images');
  let stripMetadata = $state(true);
  let preserveExtension = $state(true);
  let visibilityValue = $state<VisibilityKey>('public');
  let expirationValue = $state<ExpirationKey>('forever');
  let albums = $state<string[]>(['images']);

  let isInitialLoad = $state(true);
  let saveStatus = $state<'idle' | 'saving' | 'saved'>('idle');

  onMount(async () => {
    // Load albums
    try {
      const response = await listAlbums();
      albums = response.data.map((a) => a.album);
    } catch (err) {
      console.error('Failed to load albums:', err);
    }

    // Load saved defaults
    const defaults = getUploadDefaults();
    licenseValue = (defaults.license as LicenseKey) || 'none';
    albumValue = defaults.album || 'images';
    stripMetadata = defaults.stripMetadata;
    preserveExtension = defaults.preserveExtension;
    visibilityValue = defaults.visibility as VisibilityKey;
    expirationValue = (defaults.expiration as ExpirationKey) || 'forever';

    // Allow auto-save after initial load
    isInitialLoad = false;
  });

  // Auto-save whenever any setting changes
  $effect(() => {
    if (isInitialLoad) return;

    // Capture values in effect scope
    const uploadSettings = {
      license: licenseValue,
      album: albumValue,
      stripMetadata,
      preserveExtension,
      visibility: visibilityValue,
      expiration: expirationValue === 'forever' ? undefined : expirationValue,
    };

    // Use untrack to prevent save operations from triggering this effect
    untrack(() => {
      saveStatus = 'saving';

      // Save to localStorage immediately
      setUploadDefaults(uploadSettings);

      // Save to API (debounced)
      settingsStore.updateUpload(uploadSettings);

      saveStatus = 'saved';

      // Reset to idle after 2 seconds
      setTimeout(() => {
        saveStatus = 'idle';
      }, 2000);
    });
  });

  function handleReset() {
    clearUploadDefaults();
    licenseValue = 'none';
    albumValue = 'images';
    stripMetadata = true;
    preserveExtension = true;
    visibilityValue = 'public';
    expirationValue = 'forever';
    toast.success('Upload defaults reset to defaults');
  }
</script>

<PageMeta route="settings-upload-settings" />

<div class="space-y-6">
  <div class="flex justify-end w-full mt-0 mb-2">
    <div class="badge badge-sm {saveStatus === 'saved' ? 'badge-success' : 'badge-ghost'} gap-2">
      {#if saveStatus === 'saving'}
        <span class="loading loading-spinner loading-xs"></span>
        Saving...
      {:else if saveStatus === 'idle'}
        <UserCheck class="w-3 h-3" />
        Up to date
      {:else}
        <CircleCheckBig class="w-3 h-3" />
        Saved
      {/if}
    </div>
  </div>

  <div class="space-y-6">
    <!-- License -->
    <SettingsSelect
      title="Default License"
      description="The license that will be applied to newly uploaded images"
      id="default-license"
      label="License"
      bind:value={licenseValue}
      options={LICENSES}
    />

    <!-- Default Album -->
    <SettingsCard
      title="Default Album"
      description="Images will be uploaded to this album by default"
    >
      <div class="mt-4">
        <AlbumDropdown bind:albums bind:selectedAlbum={albumValue} />
      </div>
    </SettingsCard>

    <!-- Strip Metadata -->
    <SettingsCard
      title="Strip Metadata"
      description="Remove EXIF data and other metadata from uploaded images for privacy"
    >
      <div class="mt-4">
        <label class="cursor-pointer">
          <input
            type="checkbox"
            bind:checked={stripMetadata}
            class="toggle toggle-primary"
            aria-label="Strip Metadata"
          />
        </label>
      </div>
    </SettingsCard>

    <!-- Preserve Extension -->
    <SettingsCard
      title="Preserve Extension"
      description="Keep the original file extension when generating filenames"
    >
      <div class="mt-4">
        <label class="cursor-pointer">
          <input
            type="checkbox"
            bind:checked={preserveExtension}
            class="toggle toggle-primary"
            aria-label="Preserve Extension"
          />
        </label>
      </div>
    </SettingsCard>

    <!-- Visibility -->
    <SettingsSelect
      title="Default Visibility"
      description="Who can see newly uploaded images"
      id="default-visibility"
      label="Visibility"
      bind:value={visibilityValue}
      options={VISIBILITY_OPTIONS}
    />

    <!-- Expiration -->
    <SettingsSelect
      title="Default Expiration"
      description="Automatically delete images after a certain period"
      id="default-expiration"
      label="Expiration"
      bind:value={expirationValue}
      options={EXPIRATION_OPTIONS}
    />

    <!-- Actions -->
    <div class="flex gap-3 justify-end">
      <button type="button" onclick={handleReset} class="btn btn-ghost gap-2">
        <RotateCcw class="w-4 h-4" />
        Reset to Defaults
      </button>
    </div>
  </div>
</div>
