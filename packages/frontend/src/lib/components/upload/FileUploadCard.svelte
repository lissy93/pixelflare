<script lang="ts">
  import { slide } from 'svelte/transition';
  import type { FileMetadata } from '$lib/stores/upload.svelte';
  import Input from '$lib/components/form/Input.svelte';
  import Textarea from '$lib/components/form/Textarea.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import { Check, X, Loader2, Upload, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-svelte';

  interface Props {
    file: FileMetadata;
    uploading: boolean;
    onEdit: () => void;
    onRemove: () => void;
    horizontal?: boolean;
  }

  let { file, uploading, onEdit, onRemove, horizontal = false }: Props = $props();
  let showMore = $state(false);
</script>

<div class="card bg-base-200 shadow-lg {showMore ? 'row-span-2' : ''}">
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
        <div class="w-full bg-base-300 rounded-lg flex items-center justify-center {horizontal ? 'md:h-80' : 'h-40'}">
          <Upload class="w-12 h-12 opacity-30" />
        </div>
      {/if}

      <!-- Action Buttons - Top Corners -->
      {#if !file.uploaded}
        <!-- Delete Button - Top Left -->
        <div class="absolute top-2 left-2">
          <div class="tooltip tooltip-right" data-tip="Remove from upload">
            <button
              type="button"
              class="btn btn-square btn-sm btn-error"
              onclick={onRemove}
              disabled={uploading}
              aria-label="Remove from upload"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Edit Button - Top Right -->
        <div class="absolute top-2 right-2">
          <div class="tooltip tooltip-left" data-tip="Edit image">
            <button
              type="button"
              class="btn btn-square btn-sm btn-info"
              onclick={onEdit}
              disabled={uploading}
              aria-label="Edit image"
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
          <Loader2 class="w-4 h-4 animate-spin" />
          {file.progress}%
        </div>
      {:else if file.error}
        <div class="absolute top-2 right-2 badge badge-error gap-2">
          <X class="w-4 h-4" />
          Failed
        </div>
      {/if}
    </div>

    <!-- Progress Bar -->
    {#if file.uploading}
      <progress
        class="progress progress-primary w-full mt-4"
        value={file.progress}
        max="100"
      ></progress>
    {/if}

    <!-- Error Message -->
    {#if file.error}
      <div class="alert alert-error mt-4">
        <X class="w-5 h-5" />
        <span class="text-sm">{file.error}</span>
      </div>
    {/if}

    <!-- Metadata Fields -->
    {#if !file.uploaded}
      <div class="space-y-3 {horizontal ? 'md:flex-1 md:mt-0' : 'mt-4'}">
        <Input
          id={`filename-${file.id}`}
          label="Filename"
          bind:value={file.filename}
          disabled={uploading}
          required
        />

        {#if horizontal}
          <!-- Horizontal layout: always show all fields -->
          <TagInput
            id={`tags-${file.id}`}
            label="Tags"
            bind:tags={file.tags}
            disabled={uploading}
          />

          <Textarea
            id={`alt-${file.id}`}
            label="Alt Text"
            bind:value={file.alt}
            rows={3}
            disabled={uploading}
            placeholder="Describe the image"
          />
        {:else}
          <!-- Normal layout: collapsible details -->
          <button
            type="button"
            class="btn btn-ghost btn-sm w-full gap-2"
            onclick={() => showMore = !showMore}
            disabled={uploading}
          >
            {#if showMore}
              <ChevronUp class="w-4 h-4" />
              Hide Details
            {:else}
              <ChevronDown class="w-4 h-4" />
              Show More
            {/if}
          </button>

          {#if showMore}
            <div transition:slide={{ duration: 300 }} class="space-y-3">
              <TagInput
                id={`tags-${file.id}`}
                label="Tags"
                bind:tags={file.tags}
                disabled={uploading}
              />

              <Textarea
                id={`alt-${file.id}`}
                label="Alt Text"
                bind:value={file.alt}
                rows={2}
                disabled={uploading}
                placeholder="Describe the image"
              />
            </div>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
</div>
