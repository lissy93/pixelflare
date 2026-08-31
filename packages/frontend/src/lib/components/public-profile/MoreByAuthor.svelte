<script lang="ts">
  import { User, BookImage, Telescope } from '@lucide/svelte';

  interface Props {
    owner: string;
    displayName: string;
    albumSlug: string;
    albumPermission: string;
    albumCount?: number;
  }

  const { owner, displayName, albumSlug, albumPermission, albumCount }: Props = $props();
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body p-4 space-y-2">
    <h3 class="font-semibold flex items-center gap-2">
      <Telescope class="w-4 h-4" />
      Discover
    </h3>

    <div class="flex items-center justify-center gap-2">
      <a href="/u/{owner}" class="btn btn-sm btn-soft gap-2">
        <User class="w-4 h-4" />
        More images by {displayName}
      </a>

      {#if albumPermission !== 'private' && albumCount && albumCount > 1}
        <a href="/u/{owner}/{albumSlug}" class="btn btn-sm btn-soft gap-2">
          <BookImage class="w-4 h-4" />
          View full album ({albumCount})
        </a>
      {/if}
    </div>
  </div>
</div>
