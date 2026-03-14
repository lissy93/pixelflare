<script lang="ts">
  import type { FileMetadata } from '$lib/stores/upload.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import Textarea from '$lib/components/form/Textarea.svelte';
  import Select from '$lib/components/form/Select.svelte';
  import LicenseSelect from '$lib/components/form/LicenseSelect.svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import { EXPIRATION_OPTIONS, NSFW_ALLOWED } from '@pixflare/config';
  import { VISIBILITY_OPTIONS, LOCKED_VISIBILITY_MESSAGE } from '$lib/constants/visibility';
  import { NSFW_LOCKED_MESSAGE } from '$lib/constants/nsfw';
  import { t, m } from '$lib/utils/language';

  interface Props {
    file: FileMetadata;
    uploading: boolean;
    compact?: boolean;
    showAlbumSelector?: boolean;
    albums?: string[];
    selectedAlbum?: string;
    suggestedTags?: string[];
  }

  /* eslint-disable prefer-const */
  let {
    file = $bindable(),
    uploading,
    compact = false,
    showAlbumSelector = false,
    albums = $bindable([]),
    selectedAlbum = $bindable('images'),
    suggestedTags = [],
  }: Props = $props();
  /* eslint-enable prefer-const */
</script>

<div class="space-y-3">
  <!-- Album Selector (only in single file mode) -->
  {#if showAlbumSelector}
    <AlbumDropdown bind:albums bind:selectedAlbum disabled={uploading} />
  {/if}

  <!-- Tags -->
  <TagInput
    id={`tags-${file.id}`}
    label="Tags"
    bind:tags={file.tags}
    {suggestedTags}
    disabled={uploading}
  />

  <!-- Alt Text -->
  <Textarea
    id={`alt-${file.id}`}
    label="Alt Text"
    bind:value={file.alt}
    rows={compact ? 2 : 3}
    disabled={uploading}
    placeholder={t(m.upload_describeImage)}
  />

  <!-- Checkboxes Group -->
  <div class="space-y-2">
    <!-- NSFW -->
    <div class="form-control">
      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          bind:checked={file.nsfw}
          onchange={() => (file.nsfwManuallyModified = true)}
          disabled={!NSFW_ALLOWED || uploading}
          class="checkbox checkbox-sm"
        />
        <span class="label-text font-medium tooltip tooltip-right" data-tip={NSFW_LOCKED_MESSAGE}>
          NSFW
        </span>
      </label>
    </div>

    <!-- Strip Metadata -->
    <div class="form-control">
      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          bind:checked={file.stripMetadata}
          onchange={() => (file.stripMetadataManuallyModified = true)}
          disabled={uploading}
          class="checkbox checkbox-sm"
        />
        <span class="label-text font-medium">
          {t(m.upload_stripMetadata)}
        </span>
      </label>
    </div>

    <!-- Preserve Extension -->
    <div class="form-control">
      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          bind:checked={file.preserveExtension}
          onchange={() => (file.preserveExtensionManuallyModified = true)}
          disabled={uploading}
          class="checkbox checkbox-sm"
        />
        <span class="label-text font-medium">
          {t(m.upload_preserveExtension)}
        </span>
      </label>
    </div>

    <!-- Encrypt at Rest -->
    <div class="form-control">
      <label class="label cursor-pointer justify-start gap-3">
        <input
          type="checkbox"
          bind:checked={file.encrypt}
          onchange={() => (file.encryptManuallyModified = true)}
          disabled={uploading}
          class="checkbox checkbox-sm"
        />
        <span class="label-text font-medium">
          {t(m.upload_encryptAtRest)}
        </span>
      </label>
    </div>
  </div>

  <!-- License -->
  <LicenseSelect
    id={`license-${file.id}`}
    bind:value={file.license}
    onchange={() => {
      file.licenseManuallyModified = true;
      if (file.license === 'none') file.embedLicense = false;
    }}
    disabled={uploading}
  />

  <!-- Embed License -->
  <div class="form-control">
    <label class="label cursor-pointer justify-start gap-3">
      <input
        type="checkbox"
        checked={file.license !== 'none' && file.embedLicense}
        onchange={(e: Event) => {
          file.embedLicense = (e.target as HTMLInputElement).checked;
          file.embedLicenseManuallyModified = true;
        }}
        disabled={uploading || file.license === 'none'}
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

  <!-- Visibility -->
  <Select
    id={`visibility-${file.id}`}
    label="Visibility"
    bind:value={file.visibility}
    onchange={() => (file.visibilityManuallyModified = true)}
    tooltip={LOCKED_VISIBILITY_MESSAGE}
  >
    {#each VISIBILITY_OPTIONS as visibility}
      <option value={visibility.key} title={visibility.description}>{visibility.name}</option>
    {/each}
  </Select>

  <!-- Expiration -->
  <Select
    id={`expiration-${file.id}`}
    label="Expiration"
    bind:value={file.expiration}
    onchange={() => (file.expirationManuallyModified = true)}
    disabled={uploading}
    tooltip="Set when this image should automatically be deleted"
  >
    {#each EXPIRATION_OPTIONS as expiration}
      <option value={expiration.key} title={expiration.description}>{expiration.name}</option>
    {/each}
  </Select>
</div>
