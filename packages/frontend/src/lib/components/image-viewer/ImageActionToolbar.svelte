<script lang="ts">
  import { Trash2, Pencil, ClipboardCopy, ImageDown } from 'lucide-svelte';

  interface Props {
    onCopy: () => void;
    onDownload: () => void;
    onEdit: () => void;
    onDelete: () => void;
  }

  const { onCopy, onDownload, onEdit, onDelete }: Props = $props();
</script>

<div class="flex flex-wrap gap-2">
  <button class="btn btn-primary btn-xs sm:btn-sm md:btn-md" onclick={onCopy}>
    <ClipboardCopy class="w-4 h-4" />
    Copy URL
  </button>
  <button class="btn btn-accent btn-xs sm:btn-sm md:btn-md" onclick={onDownload}>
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
