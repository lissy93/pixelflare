<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { CircleCheckBig, RotateCcw, UserCheck } from 'lucide-svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsSelect from '$lib/components/settings/SettingsSelect.svelte';
  import LicenseSelect from '$lib/components/form/LicenseSelect.svelte';
  import CustomLicenseManager from '$lib/components/settings/CustomLicenseManager.svelte';
  import { listAlbums } from '$lib/api/client';
  import { EXPIRATION_OPTIONS, type LicenseKey, type ExpirationKey } from '@pixflare/config';
  import { VISIBILITY_OPTIONS, type VisibilityKey } from '$lib/constants/visibility';
  import {
    getUploadDefaults,
    setUploadDefaults,
    clearUploadDefaults,
  } from '$lib/utils/userSettings';
  import { settingsStore } from '$lib/stores/settings.svelte';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';

  let licenseValue = $state<LicenseKey>('none');
  let albumValue = $state('images');
  let stripMetadata = $state(true);
  let preserveExtension = $state(true);
  let visibilityValue = $state<VisibilityKey>('public');
  let expirationValue = $state<ExpirationKey>('forever');
  let embedLicense = $state(false);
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
    embedLicense = defaults.embedLicense ?? false;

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
      embedLicense,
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
    embedLicense = false;
    toast.success(t(m.common_reset));
  }
</script>

<PageMeta route="settings-upload-settings" />

<div class="space-y-6">
  <div class="flex justify-end w-full mt-0 mb-2">
    <div class="badge badge-sm {saveStatus === 'saved' ? 'badge-success' : 'badge-ghost'} gap-2">
      {#if saveStatus === 'saving'}
        <span class="loading loading-spinner loading-xs"></span>
        {t(m.common_loading)}
      {:else if saveStatus === 'idle'}
        <UserCheck class="w-3 h-3" />
        Up to date
      {:else}
        <CircleCheckBig class="w-3 h-3" />
        {t(m.common_success)}
      {/if}
    </div>
  </div>

  <div class="space-y-6">
    <!-- Default Album -->
    <SettingsCard
      id="upload-album"
      title={t(m.settings_uploadDefaults_album)}
      description={t(m.settings_uploadDefaults_album_description)}
    >
      <div class="mt-4">
        <AlbumDropdown bind:albums bind:selectedAlbum={albumValue} />
      </div>
    </SettingsCard>

    <!-- Strip Metadata -->
    <SettingsCard
      id="upload-metadata"
      title={t(m.settings_uploadDefaults_stripMetadata)}
      description={t(m.settings_uploadDefaults_stripMetadata_description)}
    >
      <div class="mt-4">
        <label class="cursor-pointer">
          <input
            type="checkbox"
            bind:checked={stripMetadata}
            class="toggle toggle-primary"
            aria-label={t(m.settings_uploadDefaults_stripMetadata)}
          />
        </label>
      </div>
    </SettingsCard>

    <!-- Preserve Extension -->
    <SettingsCard
      id="upload-extension"
      title={t(m.settings_uploadDefaults_preserveExtension)}
      description={t(m.settings_uploadDefaults_preserveExtension_description)}
    >
      <div class="mt-4">
        <label class="cursor-pointer">
          <input
            type="checkbox"
            bind:checked={preserveExtension}
            class="toggle toggle-primary"
            aria-label={t(m.settings_uploadDefaults_preserveExtension)}
          />
        </label>
      </div>
    </SettingsCard>

    <!-- Visibility -->
    <SettingsSelect
      title={t(m.settings_uploadDefaults_visibility)}
      description={t(m.settings_uploadDefaults_visibility_description)}
      cardId="upload-visibility"
      id="default-visibility"
      label={t(m.settings_uploadDefaults_visibility)}
      bind:value={visibilityValue}
      options={VISIBILITY_OPTIONS}
    />

    <!-- Expiration -->
    <SettingsSelect
      title={t(m.settings_uploadDefaults_expiration)}
      description={t(m.settings_uploadDefaults_expiration_description)}
      cardId="upload-expiration"
      id="default-expiration"
      label={t(m.settings_uploadDefaults_expiration)}
      bind:value={expirationValue}
      options={EXPIRATION_OPTIONS}
    />

    <!-- License -->
    <SettingsCard
      id="upload-license"
      title={t(m.settings_uploadDefaults_license)}
      description={t(m.settings_uploadDefaults_license_description)}
    >
      <div class="mt-4">
        <LicenseSelect
          id="default-license"
          bind:value={licenseValue}
          onchange={() => {
            if (licenseValue === 'none') embedLicense = false;
          }}
        />
      </div>
    </SettingsCard>

    <!-- Embed License by Default -->
    <SettingsCard
      id="upload-embed-license"
      title={t(m.settings_uploadDefaults_embedLicense)}
      description={t(m.settings_uploadDefaults_embedLicense_description)}
    >
      <div class="mt-4">
        <label class="cursor-pointer">
          <input
            type="checkbox"
            checked={licenseValue !== 'none' && embedLicense}
            onchange={(e: Event) => {
              embedLicense = (e.target as HTMLInputElement).checked;
            }}
            disabled={licenseValue === 'none'}
            class="toggle toggle-primary"
            aria-label={t(m.settings_uploadDefaults_embedLicense)}
          />
        </label>
      </div>
    </SettingsCard>

    <!-- Custom Licenses -->
    <CustomLicenseManager
      ondelete={(deletedKey) => {
        if (licenseValue === deletedKey) {
          licenseValue = 'none';
          embedLicense = false;
        }
      }}
    />

    <!-- Actions -->
    <div class="flex gap-3 justify-end">
      <button type="button" onclick={handleReset} class="btn btn-ghost gap-2">
        <RotateCcw class="w-4 h-4" />
        {t(m.common_reset)}
      </button>
    </div>
  </div>
</div>
