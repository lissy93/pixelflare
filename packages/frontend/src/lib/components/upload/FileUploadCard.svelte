<script lang="ts">
  import type { FileMetadata } from '$lib/stores/upload.svelte';
  import Input from '$lib/components/form/Input.svelte';
  import Textarea from '$lib/components/form/Textarea.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import { Check, X, Loader2, Upload, Pencil } from 'lucide-svelte';

  interface Props {
    file: FileMetadata;
    uploading: boolean;
    onEdit: () => void;
  }

  let { file, uploading, onEdit }: Props = $props();
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <!-- Preview & Status -->
    <div class="relative">
      {#if file.preview}
        <img
          src={file.preview}
          alt={file.name}
          class="w-full h-40 object-cover rounded-lg mb-4"
        />
      {:else}
        <div class="w-full h-40 bg-base-300 rounded-lg mb-4 flex items-center justify-center">
          <Upload class="w-12 h-12 opacity-30" />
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
        class="progress progress-primary w-full mb-4"
        value={file.progress}
        max="100"
      ></progress>
    {/if}

    <!-- Error Message -->
    {#if file.error}
      <div class="alert alert-error mb-4">
        <X class="w-5 h-5" />
        <span>{file.error}</span>
      </div>
    {/if}

    <!-- Metadata Fields -->
    {#if !file.uploaded}
      <!-- Edit Image Button -->
      <button
        type="button"
        class="btn btn-outline btn-sm w-full mb-4 gap-2"
        onclick={onEdit}
        disabled={uploading}
      >
        <Pencil class="w-4 h-4" />
        Edit Image
      </button>

      <div class="space-y-3">
        <Input
          id={`filename-${file.id}`}
          label="Filename"
          bind:value={file.filename}
          disabled={uploading}
          required
        />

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
  </div>
</div>
