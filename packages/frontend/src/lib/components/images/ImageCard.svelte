<script lang="ts">
  import type { ImageResource } from '$shared/types';
  import { formatRelativeTime, formatBytes } from '$lib/utils/format';

  let { image }: { image: ImageResource } = $props();
</script>

<a href="/app/gallery/{image.album}/{image.filename}" class="card bg-base-100 shadow-lg hover:shadow-xl transition-shadow">
  <!-- Image Preview -->
  <figure class="aspect-video bg-base-300">
    {#if image.status.uploaded}
      <img
        src={image.urls.variants.w512 || image.urls.default}
        alt={image.alt || image.filename}
        class="w-full h-full object-cover"
        loading="lazy"
      />
    {:else}
      <div class="w-full h-full flex items-center justify-center opacity-50">
        <span class="text-sm">Processing...</span>
      </div>
    {/if}
  </figure>

  <!-- Info -->
  <div class="card-body p-4">
    <h3 class="card-title text-base truncate" title={image.filename}>
      {image.filename}
    </h3>

    <div class="flex items-center gap-2 text-xs opacity-70">
      <span>{formatRelativeTime(image.created_at)}</span>
      {#if image.info.size_bytes}
        <span>•</span>
        <span>{formatBytes(image.info.size_bytes)}</span>
      {/if}
    </div>

    {#if image.tags.length > 0}
      <div class="flex flex-wrap gap-1 mt-2">
        {#each image.tags.slice(0, 3) as tag}
          <span class="badge badge-primary badge-sm">{tag}</span>
        {/each}
        {#if image.tags.length > 3}
          <span class="badge badge-ghost badge-sm">+{image.tags.length - 3}</span>
        {/if}
      </div>
    {/if}
  </div>
</a>
