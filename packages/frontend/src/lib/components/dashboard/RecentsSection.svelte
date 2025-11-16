<script lang="ts">
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    images: ImageResource[];
    tagsMap: Map<string, TagResource>;
    onDataChange: () => Promise<void>;
  }

  const { images, tagsMap, onDataChange }: Props = $props();

  const title = $derived.by(() => t(m.dashboard_recentImages_title));
  const viewAll = $derived.by(() => t(m.dashboard_recentImages_viewAll));
  const emptyTitle = $derived.by(() => t(m.dashboard_recentImages_empty));
  const uploadBtn = $derived.by(() => t(m.common_upload));
</script>

<section>
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-2xl font-bold">{title}</h2>
    <a href="/app/images" class="btn btn-sm btn-ghost">{viewAll}</a>
  </div>

  {#if images.length === 0}
    <div class="card bg-base-200 shadow-lg">
      <div class="card-body text-center py-12">
        <p class="opacity-70 mb-4">{emptyTitle}</p>
        <a href="/app/upload" class="btn btn-primary">{uploadBtn}</a>
      </div>
    </div>
  {:else}
    <ImageGrid {images} {tagsMap} showAlbumBadge={true} {onDataChange} />
  {/if}
</section>
