<script lang="ts">
  import { Image as ImageIcon } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ImageCard from '$lib/components/images/ImageCard.svelte';
  import type { ImageResource, TagResource } from '$shared/types';

  interface Props {
    images: ImageResource[];
    loading?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyActionText?: string;
    emptyActionHref?: string;
    tagsMap?: Map<string, TagResource>;
  }

  let {
    images,
    loading = false,
    emptyTitle = 'No images found',
    emptyDescription = 'Upload your first image to get started',
    emptyActionText = 'Upload Image',
    emptyActionHref = '/app/upload',
    tagsMap = new Map()
  }: Props = $props();
</script>

{#if loading}
  <LoadingSpinner />
{:else if images.length === 0}
  <EmptyState
    icon={ImageIcon}
    title={emptyTitle}
    description={emptyDescription}
    actionText={emptyActionText}
    actionHref={emptyActionHref}
  />
{:else}
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {#each images as image (image.id)}
      <ImageCard {image} {tagsMap} />
    {/each}
  </div>
{/if}
