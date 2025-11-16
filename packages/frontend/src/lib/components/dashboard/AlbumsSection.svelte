<script lang="ts">
  import { Folder } from 'lucide-svelte';
  import type { AlbumResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    albums: AlbumResource[];
  }

  const { albums }: Props = $props();

  const title = $derived.by(() => t(m.dashboard_albums_title));
  const viewAll = $derived.by(() => t(m.dashboard_albums_viewAll));
  const emptyTitle = $derived.by(() => t(m.dashboard_albums_empty));
  const emptyDescription = $derived.by(() => t(m.dashboard_albums_emptyDescription));
</script>

<section>
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-2xl font-bold">{title}</h2>
    <a href="/app/albums" class="btn btn-sm btn-ghost">{viewAll}</a>
  </div>

  {#if albums.length === 0}
    <div class="card bg-base-200 shadow-lg">
      <div class="card-body text-center py-12">
        <div class="flex justify-center mb-4">
          <Folder class="w-12 h-12 opacity-30" />
        </div>
        <p class="opacity-70 mb-2">{emptyTitle}</p>
        <p class="text-sm opacity-50">{emptyDescription}</p>
      </div>
    </div>
  {:else}
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each albums.slice(0, 6) as album}
        <a
          href="/app/albums/{album.album}"
          class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow"
        >
          <div class="card-body">
            <div class="flex items-start gap-3">
              <div class="p-2 bg-secondary text-secondary-content rounded-lg">
                <Folder class="w-5 h-5" />
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="font-semibold truncate">{album.album}</h3>
                <p class="text-sm opacity-70">
                  {t(m.albums_card_images, { count: album.count })}
                </p>
              </div>
            </div>
          </div>
        </a>
      {/each}
    </div>
  {/if}
</section>
