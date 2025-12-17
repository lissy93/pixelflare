<script lang="ts">
  import { Folder } from 'lucide-svelte';
  import type { AlbumResource } from '@pixflare/shared/types';

  interface Props {
    albums: AlbumResource[];
    owner: string;
  }

  const { albums, owner }: Props = $props();
</script>

{#if albums.length > 0}
  <section aria-labelledby="albums-heading" class="space-y-4">
    <h2 id="albums-heading" class="text-2xl font-bold flex items-center gap-2">
      <Folder class="w-6 h-6" />
      Public Albums
    </h2>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each albums as album (album.album)}
        <a
          href="/u/{owner}/{album.album}"
          class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow"
        >
          <div class="card-body flex-row items-start gap-4">
            <div class="p-3 bg-primary text-primary-content rounded-lg">
              <Folder class="w-6 h-6" />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="font-semibold truncate">{album.title}</h3>
              {#if album.description}
                <p class="text-sm opacity-70 line-clamp-2 mt-1">{album.description}</p>
              {/if}
              <div class="text-xs opacity-70 mt-2">
                {album.count} images
              </div>
            </div>
          </div>
        </a>
      {/each}
    </div>
  </section>
{/if}
