<script lang="ts">
  import { Heart } from '@lucide/svelte';
  import CollapsibleSection from './CollapsibleSection.svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { isSectionCollapsed } from '$lib/utils/homepage-sections';

  interface Props {
    images: ImageResource[];
    tagsMap: Map<string, TagResource>;
    onDataChange?: () => void | Promise<void>;
  }

  const { images, tagsMap, onDataChange }: Props = $props();

  // Limit to first 6 favourites for dashboard view
  const displayImages = $derived(images.slice(0, 6));

  const title = $derived.by(() => t(m.dashboard_favourites_title));
  const viewAll = $derived.by(() => t(m.dashboard_favourites_viewAll));
  const emptyTitle = $derived.by(() => t(m.dashboard_favourites_empty));
  const emptyDescription = $derived.by(() => t(m.dashboard_favourites_emptyDescription));
</script>

<CollapsibleSection
  id="favourites"
  {title}
  viewAllHref="/app/favourites"
  viewAllText={viewAll}
  defaultCollapsed={isSectionCollapsed('favourites')}
>
  {#if images.length === 0}
    <EmptyState
      icon={Heart}
      title={emptyTitle}
      description={emptyDescription}
      showCard={true}
      fullWidth={true}
    />
  {:else}
    <ImageGrid images={displayImages} {tagsMap} showAlbumBadge={true} {onDataChange} />
  {/if}
</CollapsibleSection>
