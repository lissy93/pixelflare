<script lang="ts">
  import Select from '$lib/components/form/Select.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import {
    LICENSES,
    EXPIRATION_OPTIONS,
    NSFW_ALLOWED,
    type LicenseKey,
    type ExpirationKey,
  } from '@pixflare/config';
  import {
    VISIBILITY_OPTIONS,
    LOCKED_VISIBILITY_MESSAGE,
    type VisibilityKey,
  } from '$lib/constants/visibility';
  import { NSFW_LOCKED_MESSAGE } from '$lib/constants/nsfw';

  interface Props {
    albums: string[];
    selectedAlbum: string;
    bulkTags: string[];
    nsfw: boolean;
    license: LicenseKey;
    visibility: VisibilityKey;
    expiration: ExpirationKey;
    permission: 'public' | 'private' | 'inherit';
    stripMetadata: boolean;
    preserveExtension: boolean;
    encrypt: boolean;
    uploading: boolean;
    onAlbumsChange?: (albums: string[]) => void;
  }

  /* eslint-disable prefer-const */
  let {
    albums = $bindable(),
    selectedAlbum = $bindable(),
    bulkTags = $bindable(),
    nsfw = $bindable(),
    license = $bindable(),
    visibility = $bindable(),
    expiration = $bindable(),
    permission = $bindable(),
    stripMetadata = $bindable(),
    preserveExtension = $bindable(),
    encrypt = $bindable(),
    uploading,
    onAlbumsChange,
  }: Props = $props();
  /* eslint-enable prefer-const */
</script>

<div class="card bg-base-200 shadow-sm lg:col-span-2">
  <div class="card-body p-4">
    <h2 class="text-lg font-semibold mb-3">Upload Settings</h2>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <!-- Album Selection -->
      <AlbumDropdown bind:albums bind:selectedAlbum disabled={uploading} {onAlbumsChange} />

      <!-- Bulk Tags -->
      <TagInput id="bulkTags" label="Bulk Tags" bind:tags={bulkTags} disabled={uploading} />

      <!-- License -->
      <Select
        id="bulk-license"
        label="License"
        bind:value={license}
        disabled={uploading}
        tooltip="Choose a license for all images"
      >
        {#each LICENSES as licenseOption}
          <option value={licenseOption.key} title={licenseOption.description}
            >{licenseOption.name}</option
          >
        {/each}
      </Select>

      <!-- Visibility -->
      <Select
        id="bulk-visibility"
        label="Visibility"
        bind:value={visibility}
        tooltip={LOCKED_VISIBILITY_MESSAGE}
      >
        {#each VISIBILITY_OPTIONS as visibilityOption}
          <option value={visibilityOption.key} title={visibilityOption.description}
            >{visibilityOption.name}</option
          >
        {/each}
      </Select>

      <!-- Expiration -->
      <Select
        id="bulk-expiration"
        label="Expiration"
        bind:value={expiration}
        disabled={uploading}
        tooltip="Set when all images should automatically be deleted"
      >
        {#each EXPIRATION_OPTIONS as expirationOption}
          <option value={expirationOption.key} title={expirationOption.description}
            >{expirationOption.name}</option
          >
        {/each}
      </Select>

      <!-- Permission -->
      <Select
        id="bulk-permission"
        label="Public Profile Permission"
        bind:value={permission}
        disabled={uploading}
        tooltip="Control whether images appear on your public profile page"
      >
        <option value="inherit">Inherit from Album (default)</option>
        <option value="public">Public - Always show on profile</option>
        <option value="private">Private - Never show on profile</option>
      </Select>

      <!-- Checkboxes -->
      <div class="space-y-2">
        <!-- NSFW -->
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              bind:checked={nsfw}
              disabled={!NSFW_ALLOWED || uploading}
              class="checkbox checkbox-sm"
            />
            <span
              class="label-text font-medium tooltip tooltip-right"
              data-tip={NSFW_LOCKED_MESSAGE}>NSFW</span
            >
          </label>
        </div>

        <!-- Strip Metadata -->
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              bind:checked={stripMetadata}
              disabled={uploading}
              class="checkbox checkbox-sm"
            />
            <span
              class="label-text font-medium tooltip tooltip-right"
              data-tip="Remove EXIF data from images on upload (applied to all files)"
              >Strip Metadata</span
            >
          </label>
        </div>

        <!-- Preserve Extension -->
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              bind:checked={preserveExtension}
              disabled={uploading}
              class="checkbox checkbox-sm"
            />
            <span
              class="label-text font-medium tooltip tooltip-right"
              data-tip="Keep the file extension in the filename (applied to all files)"
              >Preserve Extension</span
            >
          </label>
        </div>

        <!-- Encrypt at Rest -->
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              bind:checked={encrypt}
              disabled={uploading}
              class="checkbox checkbox-sm"
            />
            <span
              class="label-text font-medium tooltip tooltip-right"
              data-tip="Encrypt images at rest with AES-256-GCM (requires encryption to be enabled in settings)"
              >Encrypt at Rest</span
            >
          </label>
        </div>
      </div>
    </div>
  </div>
</div>
