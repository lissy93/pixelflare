<script lang="ts">
  import { Check, X, LoaderCircle, Clock } from '@lucide/svelte';
  import type { FileMetadata } from '$lib/stores/upload.svelte';
  import CopyInput from '$lib/components/ui/CopyInput.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { EMBED_FORMATS, formatEmbedCode } from '$lib/utils/embedCodes';
  import { t, m } from '$lib/utils/language';

  interface Props {
    files: FileMetadata[];
  }

  const { files }: Props = $props();
  let embedFormat = $state('url');

  function getStatusBadge(file: FileMetadata) {
    if (file.uploaded) {
      return { label: 'Success', class: 'badge-success', icon: Check };
    }
    if (file.uploading) {
      return { label: 'Uploading...', class: 'badge-info', icon: LoaderCircle };
    }
    if (file.error) {
      return { label: 'Error', class: 'badge-error', icon: X };
    }
    return { label: 'Waiting', class: 'badge-ghost', icon: Clock };
  }

  function getProgressClass(progress: number): string {
    if (progress >= 100) return 'progress-success';
    if (progress >= 60) return 'progress-warning';
    return 'progress-info';
  }

  function getImageLink(file: FileMetadata): string {
    if (!file.album || !file.filename) return '#';
    return `/app/albums/${file.album}/${file.filename}`;
  }

  function getEmbedCode(file: FileMetadata): string {
    if (!file.imageUrl) return '';
    return formatEmbedCode(file.imageUrl, embedFormat, file.alt || file.filename);
  }
</script>

<div class="space-y-3">
  <!-- Embed Format Selector -->
  <div class="flex justify-end">
    <div class="w-full sm:w-64">
      <Select
        bind:value={embedFormat}
        options={EMBED_FORMATS}
        label="Embed Format"
        id="embed-format-select"
      />
    </div>
  </div>

  {#each files as file (file.id)}
    {@const status = getStatusBadge(file)}
    {@const canNavigate = file.uploaded || (!file.uploading && file.imageId)}
    {@const Icon = status.icon}

    <div class="card bg-base-200 shadow-sm">
      <div class="card-body p-4">
        <div class="flex items-start gap-4">
          <!-- Thumbnail -->
          <div class="flex-shrink-0 w-24 h-24 relative">
            {#if file.preview || file.imageUrl}
              <img
                src={file.preview || file.imageUrl}
                alt={file.filename}
                class="w-full h-full object-cover rounded-lg"
              />
            {:else}
              <div class="w-full h-full bg-base-300 rounded-lg flex items-center justify-center">
                <span class="text-xs opacity-50">{t(m.images_noPreview)}</span>
              </div>
            {/if}

            <!-- Progress overlay for uploading files -->
            {#if file.uploading}
              <div class="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                <span class="text-white font-bold text-lg">{file.progress}%</span>
              </div>
            {/if}
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            <!-- Filename with status badge -->
            <div class="flex flex-col justify-between sm:flex-row sm:items-center gap-2 mb-2">
              {#if canNavigate}
                <a
                  href={getImageLink(file)}
                  class="font-medium hover:underline truncate max-w-full md:max-w-xs"
                >
                  {file.filename}
                </a>
              {:else}
                <span class="font-medium truncate max-w-full md:max-w-xs">{file.filename}</span>
              {/if}

              <div class="badge {status.class} gap-1 flex-shrink-0">
                <Icon class="w-3 h-3 {file.uploading ? 'animate-spin' : ''}" />
                {status.label}
              </div>
            </div>

            <!-- Error message -->
            {#if file.error}
              <div class="alert alert-error alert-soft alert-sm mb-3">
                <X class="w-4 h-4" />
                <span class="text-sm">{file.error}</span>
              </div>
            {/if}

            <!-- Embed code (for successful uploads) -->
            {#if file.uploaded && file.imageUrl}
              <CopyInput
                value={getEmbedCode(file)}
                label={EMBED_FORMATS.find((f) => f.value === embedFormat)?.label || 'Embed Code'}
              />
            {/if}

            <!-- Progress bar at bottom (for uploading) -->
            {#if file.uploading}
              <div class="mt-3">
                <progress
                  class="progress {getProgressClass(file.progress)} w-full"
                  value={file.progress}
                  max="100"
                ></progress>
              </div>
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/each}
</div>
