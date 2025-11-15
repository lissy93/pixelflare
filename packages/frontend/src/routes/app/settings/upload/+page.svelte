<script lang="ts">
  import { onMount } from 'svelte';
  import { RotateCcw } from 'lucide-svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import SettingsSelect from '$lib/components/settings/SettingsSelect.svelte';
  import ToggleSetting from '$lib/components/settings/ToggleSetting.svelte';
  import { listAlbums } from '$lib/api/client';
  import { LICENSES } from '@pixflare/config';
  import { VISIBILITY_OPTIONS } from '$lib/constants/visibility';
  import { EXPIRATION_OPTIONS } from '$lib/constants/expiration';
  import type { ExpirationKey } from '$lib/constants/expiration';
  import type { VisibilityKey } from '$lib/constants/visibility';
  import type { LicenseKey } from '@pixflare/config';
  import {
    getUploadDefaults,
    setUploadDefaults,
    clearUploadDefaults,
  } from '$lib/utils/userSettings';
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

    saveStatus = 'saving';
    setUploadDefaults({
      license: licenseValue,
      album: albumValue,
      stripMetadata,
      preserveExtension,
      visibility: visibilityValue,
      expiration: expirationValue === 'forever' ? undefined : expirationValue,
    });
    saveStatus = 'saved';

    // Reset to idle after 2 seconds
    setTimeout(() => {
      saveStatus = 'idle';
    }, 2000);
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

<svelte:head>
  <title>Upload Defaults - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <div class="flex items-start justify-between gap-4">
    <SettingsPageHeader
      title="Upload Defaults"
      description="Set default values that will be pre-filled when uploading new images. Changes are saved automatically."
    />
    <div class="flex-shrink-0 w-20 flex justify-end">
      {#if saveStatus !== 'idle'}
        <div
          class="badge badge-sm {saveStatus === 'saved' ? 'badge-success' : 'badge-ghost'} gap-2"
        >
          {#if saveStatus === 'saving'}
            <span class="loading loading-spinner loading-xs"></span>
            Saving...
          {:else}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
            Saved
          {/if}
        </div>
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
