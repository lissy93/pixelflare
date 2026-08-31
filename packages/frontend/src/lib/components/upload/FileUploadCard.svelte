<script lang="ts">
  import { slide } from 'svelte/transition';
  import type { FileMetadata } from '$lib/stores/upload.svelte';
  import ImageMetadataFields from './ImageMetadataFields.svelte';
  import {
    Check,
    X,
    LoaderCircle,
    Upload,
    Pencil,
    Trash2,
    ChevronDown,
    ChevronUp,
    CircleX,
  } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    file: FileMetadata;
    uploading: boolean;
    onEdit: () => void;
    onRemove: () => void;
    horizontal?: boolean;
    bulkTags: string[];
    albums?: string[];
    selectedAlbum?: string;
    suggestedTags?: string[];
  }

  /* eslint-disable prefer-const */
  let {
    file = $bindable(),
    uploading,
    onEdit,
    onRemove,
    horizontal = false,
    bulkTags: _bulkTags,
    albums = $bindable([]),
    selectedAlbum = $bindable('images'),
    suggestedTags = [],
  }: Props = $props();
  /* eslint-enable prefer-const */
  let showMore = $state(false);
</script>

<div class="card bg-base-200 shadow-md {showMore ? 'row-span-3' : ''}">
  <div class="card-body p-4 {horizontal ? 'md:flex md:flex-row md:gap-6 md:items-start' : ''}">
    <!-- Preview & Status -->
    <div class="relative {horizontal ? 'md:w-80 md:flex-shrink-0' : ''}">
      {#if file.preview}
        <img
          src={file.preview}
          alt={file.name}
          class="w-full object-cover rounded-lg {horizontal ? 'md:h-80' : 'h-40'}"
        />
      {:else}
        <div
          class="w-full bg-base-300 rounded-lg flex items-center justify-center {horizontal
            ? 'md:h-80'
            : 'h-40'}"
        >
          <Upload class="w-12 h-12 opacity-30" />
        </div>
      {/if}

      <!-- Action Buttons - Top Corners -->
      {#if !file.uploaded}
        <!-- Delete Button - Top Left -->
        <div class="absolute top-2 left-2">
          <div class="tooltip tooltip-right" data-tip={t(m.upload_removeFromUpload)}>
            <button
              type="button"
              class="btn btn-square btn-sm btn-error"
              onclick={onRemove}
              disabled={uploading}
              aria-label={t(m.upload_removeFromUpload)}
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Edit Button - Top Right -->
        <div class="absolute top-2 right-2">
          <div class="tooltip tooltip-left" data-tip={t(m.images_editImage)}>
            <button
              type="button"
              class="btn btn-square btn-sm btn-info"
              onclick={onEdit}
              disabled={uploading}
              aria-label={t(m.images_editImage)}
            >
              <Pencil class="w-4 h-4" />
            </button>
          </div>
        </div>
      {/if}

      <!-- Status Badge -->
      {#if file.uploaded}
        <div class="absolute top-2 right-2 badge badge-success gap-2">
          <Check class="w-4 h-4" />
          Uploaded
        </div>
      {:else if file.uploading}
        <div class="absolute top-2 right-2 badge badge-info gap-2">
          <LoaderCircle class="w-4 h-4 animate-spin" />
          {file.progress}%
        </div>
      {:else if file.error}
        <div class="absolute top-2 right-2 badge badge-error gap-2">
          <X class="w-4 h-4" />
          Failed
        </div>
      {/if}

      {#if file.error && horizontal}
        <div class="alert alert-soft alert-error mt-4">
          <CircleX class="w-5 h-5" />
          <span class="text-sm">{file.error}</span>
        </div>
      {/if}
    </div>

    <!-- Progress Bar -->
    {#if file.uploading}
      <progress class="progress progress-primary w-full mt-4" value={file.progress} max="100"
      ></progress>
    {/if}

    <!-- Error Message -->
    {#if file.error && !horizontal}
      <div class="alert alert-soft alert-error mt-4">
        <CircleX class="w-5 h-5" />
        <span class="text-sm">{file.error}</span>
      </div>
    {/if}

    <!-- Metadata Fields -->
    {#if !file.uploaded}
      <div class="space-y-3 {horizontal ? 'md:flex-1 md:mt-0' : 'mt-4'}">
        <!-- Filename with inline toggle button -->
        <div class="form-control w-full">
          <label class="label pb-1" for={`filename-${file.id}`}>
            <span class="label-text font-medium">
              Filename
              <span class="text-error">*</span>
            </span>
          </label>
          <div class="flex gap-2 items-center">
            <input
              id={`filename-${file.id}`}
              type="text"
              class="input {horizontal ? 'input-md' : 'input-sm'} input-bordered flex-1"
              bind:value={file.filename}
              disabled={uploading}
              required
            />
            {#if !horizontal}
              <div
                class="tooltip tooltip-left"
                data-tip={showMore ? 'Hide Details' : 'Show Details'}
              >
                <button
                  type="button"
                  class="btn btn-sm btn-square"
                  onclick={() => (showMore = !showMore)}
                  disabled={uploading}
                  aria-label={showMore ? 'Hide Details' : 'Show Details'}
                >
                  {#if showMore}
                    <ChevronUp class="w-4 h-4" />
                  {:else}
                    <ChevronDown class="w-4 h-4" />
                  {/if}
                </button>
              </div>
            {/if}
          </div>
        </div>

        {#if horizontal}
          <!-- Horizontal layout: always show all fields with album selector -->
          <ImageMetadataFields
            bind:file
            {uploading}
            showAlbumSelector={true}
            bind:albums
            bind:selectedAlbum
            {suggestedTags}
          />
        {:else}
          <!-- Normal layout: collapsible details -->
          {#if showMore}
            <div transition:slide={{ duration: 300 }}>
              <ImageMetadataFields bind:file {uploading} compact {suggestedTags} />
            </div>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
</div>
