<script lang="ts">
  import { Star } from '@lucide/svelte';
  import { fly, fade } from 'svelte/transition';

  interface Props {
    isFavourited: boolean;
    loading?: boolean;
    visible?: boolean;
    onToggle: (e: MouseEvent) => void;
  }

  const { isFavourited, loading = false, visible = true, onToggle }: Props = $props();
</script>

{#if visible || isFavourited}
  <button
    class="absolute top-2 right-2 btn btn-circle btn-sm {isFavourited
      ? 'btn-warning'
      : 'btn-ghost bg-base-100/80'} transition-all"
    in:fly={{ x: 6, y: -6, duration: 200, opacity: 0 }}
    out:fade={{ duration: 150 }}
    onclick={onToggle}
    disabled={loading}
    aria-label={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
  >
    {#if loading}
      <span class="loading loading-spinner loading-xs"></span>
    {:else}
      <Star class="w-4 h-4 {isFavourited ? 'fill-current' : ''}" />
    {/if}
  </button>
{/if}
