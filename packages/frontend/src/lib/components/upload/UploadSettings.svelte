<script lang="ts">
  import Select from '$lib/components/form/Select.svelte';
  import LicenseSelect from '$lib/components/form/LicenseSelect.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import { t, m } from '$lib/utils/language';
  import {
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
    stripMetadata: boolean;
    preserveExtension: boolean;
    encrypt: boolean;
    embedLicense: boolean;
    uploading: boolean;
    suggestedTags?: string[];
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
    stripMetadata = $bindable(),
    preserveExtension = $bindable(),
    encrypt = $bindable(),
    embedLicense = $bindable(),
    uploading,
    suggestedTags = [],
    onAlbumsChange,
  }: Props = $props();
  /* eslint-enable prefer-const */
</script>

<div class="card bg-base-200 shadow-sm lg:col-span-2">
  <div class="card-body p-4">
    <h2 class="text-lg font-semibold mb-3">{t(m.upload_settings)}</h2>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <!-- Album Selection -->
      <AlbumDropdown bind:albums bind:selectedAlbum disabled={uploading} {onAlbumsChange} />

      <!-- Bulk Tags -->
      <TagInput
        id="bulkTags"
        label="Bulk Tags"
        bind:tags={bulkTags}
        {suggestedTags}
        disabled={uploading}
      />

      <!-- License -->
      <LicenseSelect
        id="bulk-license"
        bind:value={license}
        disabled={uploading}
        tooltip="Choose a license for all images"
        onchange={() => {
          if (license === 'none') embedLicense = false;
        }}
      />

      <!-- Visibility -->
      <Select
        id="bulk-visibility"
        label="Visibility"
        bind:value={visibility}
        tooltip={LOCKED_VISIBILITY_MESSAGE}
      >
        {#each VISIBILITY_OPTIONS as visibilityOption}
          <option value={visibilityOption.key} title={visibilityOption.description}>
            {visibilityOption.name}
          </option>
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
          <option value={expirationOption.key} title={expirationOption.description}>
            {expirationOption.name}
          </option>
        {/each}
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
              data-tip={NSFW_LOCKED_MESSAGE}
            >
              NSFW
            </span>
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
            >
              {t(m.upload_stripMetadata)}
            </span>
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
            >
              {t(m.upload_preserveExtension)}
            </span>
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
            >
              {t(m.upload_encryptAtRest)}
            </span>
          </label>
        </div>

        <!-- Embed License -->
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              checked={license !== 'none' && embedLicense}
              onchange={(e: Event) => {
                embedLicense = (e.target as HTMLInputElement).checked;
              }}
              disabled={uploading || license === 'none'}
              class="checkbox checkbox-sm"
            />
            <span
              class="label-text font-medium tooltip tooltip-right"
              data-tip="Write license information into the image file's metadata (XMP/IPTC)"
            >
              Embed License in File
            </span>
          </label>
        </div>
      </div>
    </div>
  </div>
</div>
