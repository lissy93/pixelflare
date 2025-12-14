<script lang="ts">
  import type { FileMetadata } from '$lib/stores/upload.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import Textarea from '$lib/components/form/Textarea.svelte';
  import Select from '$lib/components/form/Select.svelte';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import { LICENSES, EXPIRATION_OPTIONS, NSFW_ALLOWED } from '@pixflare/config';
  import { VISIBILITY_OPTIONS, LOCKED_VISIBILITY_MESSAGE } from '$lib/constants/visibility';
  import { NSFW_LOCKED_MESSAGE } from '$lib/constants/nsfw';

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
    placeholder="Describe the image"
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
        <span
          class="label-text font-medium tooltip tooltip-right"
          data-tip="Remove EXIF data from the image on upload"
        >
          Strip Metadata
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
        <span
          class="label-text font-medium tooltip tooltip-right"
          data-tip="Keep the file extension in the filename"
        >
          Preserve Extension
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
        <span
          class="label-text font-medium tooltip tooltip-right"
          data-tip="Encrypt image at rest with AES-256-GCM (requires encryption enabled in settings)"
        >
          Encrypt at Rest
        </span>
      </label>
    </div>
  </div>

  <!-- License -->
  <Select
    id={`license-${file.id}`}
    label="License"
    bind:value={file.license}
    onchange={() => (file.licenseManuallyModified = true)}
    disabled={uploading}
    tooltip="Choose a license for this image"
  >
    {#each LICENSES as license}
      <option value={license.key} title={license.description}>{license.name}</option>
    {/each}
  </Select>

  <!-- Visibility -->
  <Select
    id={`visibility-${file.id}`}
    label="Visibility"
    bind:value={file.visibility}
    onchange={() => (file.visibilityManuallyModified = true)}
    disabled={true}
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
