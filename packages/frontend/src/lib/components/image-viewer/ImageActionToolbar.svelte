<script lang="ts">
  import { Trash2, Pencil, ClipboardCopy, ImageDown } from 'lucide-svelte';
  import { tooltip } from '$lib/actions/tooltip';

  interface Props {
    onCopy: () => void;
    onDownload: () => void;
    onEdit: () => void;
    onDelete: () => void;
    isEncrypted?: boolean;
    hasTokenUrl?: boolean;
  }

  const {
    onCopy,
    onDownload,
    onEdit,
    onDelete,
    isEncrypted = false,
    hasTokenUrl = false,
  }: Props = $props();

  const isDisabled = $derived(isEncrypted && !hasTokenUrl);
</script>

<div class="flex flex-wrap gap-2">
  <button
    class="btn btn-primary btn-xs sm:btn-sm md:btn-md {isDisabled
      ? 'bg-primary/70 grayscale-75 cursor-not-allowed'
      : ''}"
    onclick={onCopy}
    use:tooltip={isDisabled ? { text: 'Generate access token first', position: 'bottom' } : ''}
  >
    <ClipboardCopy class="w-4 h-4" />
    Copy URL
  </button>
  <button
    class="btn btn-accent btn-xs sm:btn-sm md:btn-md {isDisabled
      ? 'bg-accent/70  grayscale-75 cursor-not-allowed'
      : ''}"
    onclick={onDownload}
    use:tooltip={isDisabled
      ? { text: 'Generate access token to download', position: 'bottom' }
      : ''}
  >
    <ImageDown class="w-4 h-4" />
    Download
  </button>
  <button class="btn btn-info btn-xs sm:btn-sm md:btn-md" onclick={onEdit}>
    <Pencil class="w-4 h-4" />
    Edit
  </button>
  <button class="btn btn-error btn-xs sm:btn-sm md:btn-md" onclick={onDelete}>
    <Trash2 class="w-4 h-4" />
    Delete
  </button>
</div>
