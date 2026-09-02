<script lang="ts">
  import { Album, Link, Lock } from '@lucide/svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';
  import { getTagColorClass } from '$lib/constants/colors';
  import type { ImageResource, TagResource } from '@pixflare/shared';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
    tagsMap: Map<string, TagResource>;
    shortUrlDisplay: string;
    onCopyShortUrl: () => void;
  }

  const { image, tagsMap, shortUrlDisplay, onCopyShortUrl }: Props = $props();

  const publicImageUrl = $derived(`/u/${image.owner}/${image.album}/${image.filename}`);

  const albumColorClass = $derived(
    getTagColorClass(albumsStore.albums.find((a) => a.album === image.album)?.color)
  );
</script>

<div class="flex items-center gap-2 flex-wrap">
  <a
    href="/app/albums/{image.album}"
    class="badge badge-sm gap-1 hover:brightness-110 transition-all {albumColorClass
      ? `${albumColorClass} text-black`
      : 'badge-primary'}"
  >
    <Album class="w-3 h-3" />
    {image.album}
  </a>
  {#each image.tags as tag (tag)}
    <TagChip {tag} color={tagsMap.get(tag)?.color} />
  {/each}
  {#if image.visibility === 'private'}
    <span class="badge badge-ghost badge-sm">Private</span>
  {:else if image.visibility === 'unlisted'}
    <a
      href={publicImageUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="badge badge-info badge-sm hover:brightness-110 transition-all"
      title={t(m.image_viewInPublicProfile)}
    >
      Unlisted
    </a>
  {:else}
    <a
      href={publicImageUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="badge badge-success badge-sm hover:brightness-110 transition-all"
      title={t(m.image_viewInPublicProfile)}
    >
      Public
    </a>
  {/if}
  {#if image.status.is_encrypted}
    <span class="badge badge-warning badge-sm gap-1">
      <Lock class="w-3 h-3" />
      Encrypted
    </span>
  {/if}
  <button
    type="button"
    class="badge badge-soft badge-primary badge-sm gap-1 truncate text-base-content/60 hover:text-base-content transition-all cursor-pointer"
    title={t(m.image_clickToCopyShortUrl)}
    onclick={onCopyShortUrl}
  >
    <Link class="w-3 h-3" />
    {shortUrlDisplay}
  </button>
</div>
