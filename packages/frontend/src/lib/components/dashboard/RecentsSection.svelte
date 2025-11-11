<script lang="ts">
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import type { ImageResource, TagResource } from '$shared/types';

  interface Props {
    images: ImageResource[];
    tagsMap: Map<string, TagResource>;
    onDataChange: () => Promise<void>;
  }

  const { images, tagsMap, onDataChange }: Props = $props();
</script>

<section>
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-2xl font-bold">Recent Images</h2>
    <a href="/app/images" class="btn btn-sm btn-ghost">View All</a>
  </div>

  {#if images.length === 0}
    <div class="card bg-base-200 shadow-lg">
      <div class="card-body text-center py-12">
        <p class="opacity-70 mb-4">No images yet</p>
        <a href="/app/upload" class="btn btn-primary">Upload Your First Image</a>
      </div>
    </div>
  {:else}
    <ImageGrid {images} {tagsMap} showAlbumBadge={true} {onDataChange} />
  {/if}
</section>
