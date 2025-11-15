<script lang="ts">
  import { onMount } from 'svelte';
  import { RotateCcw } from 'lucide-svelte';
  import Select from '$lib/components/form/Select.svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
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

    setUploadDefaults({
      license: licenseValue,
      album: albumValue,
      stripMetadata,
      preserveExtension,
      visibility: visibilityValue,
      expiration: expirationValue === 'forever' ? undefined : expirationValue,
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

<svelte:head>
  <title>Upload Defaults - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <div>
    <h2 class="text-2xl font-bold">Upload Defaults</h2>
    <p class="text-base-content/70 mt-1">
      Set default values that will be pre-filled when uploading new images. Changes are saved automatically.
    </p>
  </div>

  <div class="space-y-6">
    <!-- License -->
    <SettingsCard
      title="Default License"
      description="The license that will be applied to newly uploaded images"
    >
      <div class="mt-4">
        <Select id="default-license" label="License" bind:value={licenseValue}>
          {#each LICENSES as license}
            <option value={license.key} title={license.description}>{license.name}</option>
          {/each}
        </Select>
      </div>
    </SettingsCard>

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
    <div class="card bg-base-200">
      <div class="card-body">
        <ToggleSetting
          title="Strip Metadata"
          description="Remove EXIF data and other metadata from uploaded images for privacy"
          bind:checked={stripMetadata}
        />
      </div>
    </div>

    <!-- Preserve Extension -->
    <div class="card bg-base-200">
      <div class="card-body">
        <ToggleSetting
          title="Preserve Extension"
          description="Keep the original file extension when generating filenames"
          bind:checked={preserveExtension}
        />
      </div>
    </div>

    <!-- Visibility -->
    <SettingsCard title="Default Visibility" description="Who can see newly uploaded images">
      <div class="mt-4">
        <Select id="default-visibility" label="Visibility" bind:value={visibilityValue}>
          {#each VISIBILITY_OPTIONS as visibility}
            <option value={visibility.key} title={visibility.description}>
              {visibility.name}
            </option>
          {/each}
        </Select>
      </div>
    </SettingsCard>

    <!-- Expiration -->
    <SettingsCard
      title="Default Expiration"
      description="Automatically delete images after a certain period"
    >
      <div class="mt-4">
        <Select id="default-expiration" label="Expiration" bind:value={expirationValue}>
          {#each EXPIRATION_OPTIONS as expiration}
            <option value={expiration.key} title={expiration.description}>
              {expiration.name}
            </option>
          {/each}
        </Select>
      </div>
    </SettingsCard>

    <!-- Actions -->
    <div class="flex gap-3 justify-end">
      <button type="button" onclick={handleReset} class="btn btn-ghost gap-2">
        <RotateCcw class="w-4 h-4" />
        Reset to Defaults
      </button>
    </div>
  </div>
</div>
