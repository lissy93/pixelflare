<script lang="ts">
  import CollapsibleSection from './CollapsibleSection.svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { ImageOff } from '@lucide/svelte';
  import { isSectionCollapsed } from '$lib/utils/homepage-sections';

  interface Props {
    images: ImageResource[];
    tagsMap: Map<string, TagResource>;
    onDataChange?: () => void | Promise<void>;
  }

  const { images, tagsMap, onDataChange }: Props = $props();

  const title = $derived.by(() => t(m.dashboard_recentImages_title));
  const viewAll = $derived.by(() => t(m.dashboard_recentImages_viewAll));
  const emptyTitle = $derived.by(() => t(m.dashboard_recentImages_empty));
  const uploadBtn = $derived.by(() => t(m.common_upload));
</script>

<CollapsibleSection
  id="recent-images"
  {title}
  viewAllHref="/app/images"
  viewAllText={viewAll}
  defaultCollapsed={isSectionCollapsed('recent-images')}
>
  {#if images.length === 0}
    <EmptyState
      fullWidth={true}
      title={emptyTitle}
      actionText={uploadBtn}
      actionHref="/app/upload"
      showCard={true}
      icon={ImageOff}
    />
  {:else}
    <ImageGrid {images} {tagsMap} showAlbumBadge={true} {onDataChange} />
  {/if}
</CollapsibleSection>
