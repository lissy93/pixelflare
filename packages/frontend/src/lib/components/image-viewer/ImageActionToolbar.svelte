<script lang="ts">
  import {
    Trash2,
    Pencil,
    ClipboardCopy,
    ImageDown,
    Share2,
    RefreshCw,
    ChevronDown,
    ImagePlus,
    FolderInput,
  } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';

  interface Props {
    onCopy: () => void;
    onDownload: () => void;
    onEdit: () => void;
    onEditImage?: () => void;
    onMove?: () => void;
    onDelete: () => void;
    onReplace?: () => void;
    onShare?: () => void;
    isEncrypted?: boolean;
    hasTokenUrl?: boolean;
    visibility?: 'public' | 'private' | 'unlisted';
    canEditImage?: boolean;
    canMove?: boolean;
  }

  const {
    onCopy,
    onDownload,
    onEdit,
    onEditImage,
    onMove,
    onDelete,
    onReplace,
    onShare,
    isEncrypted = false,
    hasTokenUrl = false,
    visibility,
    canEditImage = true,
    canMove = true,
  }: Props = $props();

  const isDisabled = $derived(isEncrypted && !hasTokenUrl);
  const showShare = $derived(visibility === 'public' && onShare);
  let dropdownOpen = $state(false);
  let dropdownRef = $state<HTMLDivElement | null>(null);

  function toggleDropdown() {
    dropdownOpen = !dropdownOpen;
  }

  function handleAction(action: () => void) {
    dropdownOpen = false;
    action();
  }

  function handleClickOutside(e: MouseEvent) {
    if (dropdownRef && !dropdownRef.contains(e.target as Node)) {
      dropdownOpen = false;
    }
  }

  $effect(() => {
    if (dropdownOpen) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 0);
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  });
</script>

<div class="flex flex-wrap gap-2">
  {#if showShare}
    <button class="btn btn-secondary btn-soft btn-xs sm:btn-sm md:btn-md" onclick={onShare}>
      <Share2 class="w-5 h-5" />
    </button>
  {/if}
  <button
    class="btn btn-soft btn-primary btn-xs sm:btn-sm md:btn-md {isDisabled
      ? 'bg-primary/70 grayscale-75 cursor-not-allowed'
      : ''}"
    onclick={onCopy}
    use:tooltip={isDisabled ? { text: 'Generate access token first', position: 'bottom' } : ''}
  >
    <ClipboardCopy class="w-4 h-4" />
    <span class="hidden 2xl:contents">Copy URL</span>
  </button>
  <button
    class="hidden 2xl:flex btn btn-soft btn-accent btn-xs sm:btn-sm md:btn-md {isDisabled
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

  <!-- Desktop: Show action buttons inline -->
  <div class="hidden 2xl:contents">
    <button class="btn btn-soft btn-info btn-xs sm:btn-sm md:btn-md" onclick={onEdit}>
      <Pencil class="w-4 h-4" />
      Edit Info
    </button>
    {#if onEditImage && canEditImage}
      <button class="btn btn-soft btn-info btn-xs sm:btn-sm md:btn-md" onclick={onEditImage}>
        <ImagePlus class="w-4 h-4" />
        Edit Image
      </button>
    {/if}
    {#if onMove && canMove}
      <button class="btn btn-soft btn-secondary btn-xs sm:btn-sm md:btn-md" onclick={onMove}>
        <FolderInput class="w-4 h-4" />
        Move
      </button>
    {/if}
    {#if onReplace}
      <button class="btn btn-soft btn-warning btn-xs sm:btn-sm md:btn-md" onclick={onReplace}>
        <RefreshCw class="w-4 h-4" />
        Replace
      </button>
    {/if}
    <button class="btn btn-soft btn-error btn-xs sm:btn-sm md:btn-md" onclick={onDelete}>
      <Trash2 class="w-4 h-4" />
      Delete
    </button>
  </div>

  <!-- Mobile/Tablet: Show actions in dropdown -->
  <div class="dropdown dropdown-end 2xl:hidden" bind:this={dropdownRef}>
    <button
      class="btn btn-info btn-xs sm:btn-sm md:btn-md"
      onclick={toggleDropdown}
      aria-label="Actions menu"
      aria-expanded={dropdownOpen}
    >
      Actions
      <ChevronDown class="w-4 h-4" />
    </button>
    {#if dropdownOpen}
      <ul class="dropdown-content menu bg-base-200 rounded-box shadow-lg z-10 w-52 p-2 mt-1">
        <li>
          <button
            class="flex items-center gap-2 text-success"
            onclick={() => handleAction(onDownload)}
          >
            <ImageDown class="w-4 h-4" />
            Download
          </button>
        </li>
        <li>
          <button class="flex items-center gap-2 text-info" onclick={() => handleAction(onEdit)}>
            <Pencil class="w-4 h-4" />
            Edit Info
          </button>
        </li>
        {#if onEditImage && canEditImage}
          <li>
            <button
              class="flex items-center gap-2 text-info"
              onclick={() => handleAction(onEditImage)}
            >
              <ImagePlus class="w-4 h-4" />
              Edit Image
            </button>
          </li>
        {/if}
        {#if onMove && canMove}
          <li>
            <button class="flex items-center gap-2" onclick={() => handleAction(onMove)}>
              <FolderInput class="w-4 h-4" />
              Move
            </button>
          </li>
        {/if}
        {#if onReplace}
          <li>
            <button
              class="flex items-center gap-2 text-warning"
              onclick={() => handleAction(onReplace)}
            >
              <RefreshCw class="w-4 h-4" />
              Replace
            </button>
          </li>
        {/if}
        <li>
          <button class="flex items-center gap-2 text-error" onclick={() => handleAction(onDelete)}>
            <Trash2 class="w-4 h-4" />
            Delete
          </button>
        </li>
      </ul>
    {/if}
  </div>
</div>
