<script lang="ts">
  import { Heart } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import type { ImageResource, TagResource } from '$shared/types';

  interface Props {
    images: ImageResource[];
    tagsMap: Map<string, TagResource>;
    onDataChange: () => Promise<void>;
  }

  let { images, tagsMap, onDataChange }: Props = $props();

  // Limit to first 6 favourites for dashboard view
  let displayImages = $derived(images.slice(0, 6));
</script>

<section>
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-2xl font-bold">Favourites</h2>
    <a href="/app/favourites" class="btn btn-sm btn-ghost">View All</a>
  </div>

  {#if images.length === 0}
    <div class="card bg-base-200 shadow-lg">
      <div class="card-body text-center py-12">
        <div class="flex justify-center mb-4">
          <Heart class="w-12 h-12 opacity-30" />
        </div>
        <p class="opacity-70 mb-2">No favourites yet</p>
        <p class="text-sm opacity-50">
          Mark images as favourites to see them here
        </p>
      </div>
    </div>
  {:else}
    <ImageGrid images={displayImages} {tagsMap} showAlbumBadge={true} {onDataChange} />
  {/if}
</section>
