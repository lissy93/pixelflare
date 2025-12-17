<script lang="ts">
  import { Image } from 'lucide-svelte';
  import PublicImageCard from './PublicImageCard.svelte';
  import type { ImageResource } from '@pixflare/shared/types';

  interface Props {
    images: ImageResource[];
    owner: string;
  }

  const { images, owner }: Props = $props();
</script>

{#if images.length > 0}
  <section aria-labelledby="images-heading" class="space-y-4">
    <h2 id="images-heading" class="text-2xl font-bold flex items-center gap-2">
      <Image class="w-6 h-6" />
      Public Images
    </h2>
    <div class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {#each images as image (image.id)}
        <PublicImageCard {image} {owner} album={image.album} />
      {/each}
    </div>
  </section>
{/if}
