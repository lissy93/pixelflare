<script lang="ts">
  /**
   * RequestsFlowDiagram Component
   *
   * Sankey diagram showing flow from owner → album → image → variant.
   * Includes top N selector to control how many images are displayed.
   */

  import { ChartNetwork } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';
  import SankeyChart from '$lib/components/charts/SankeyChart.svelte';

  /* eslint-disable prefer-const */
  let {
    topImagesCount = $bindable(25),
    stats,
    loading = false,
  }: {
    stats: UsageStatsResource | null;
    loading?: boolean;
    topImagesCount?: number;
  } = $props();
  /* eslint-enable prefer-const */

  // Transform image flow data into Sankey diagram format
  const sankeyData = $derived.by(() => {
    if (!stats?.image_flow || stats.image_flow.length === 0) {
      return { nodes: [], links: [], metadata: {} };
    }

    const nodes = new Set<string>();
    const links: Array<{ source: string; target: string; value: number }> = [];
    const metadata: Record<string, { imageId: string; owner: string; album: string }> = {};

    // Get top N images by total requests
    const imageRequestTotals = new Map<string, number>();
    const imageIdMap = new Map<string, { imageId: string; owner: string; album: string }>();

    for (const row of stats.image_flow) {
      const imageKey = row.filename;
      imageRequestTotals.set(imageKey, (imageRequestTotals.get(imageKey) || 0) + row.requests);
      imageIdMap.set(imageKey, {
        imageId: row.image_id,
        owner: row.owner,
        album: row.album_slug,
      });
    }

    const topImages = Array.from(imageRequestTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topImagesCount)
      .map(([key]) => key);

    const topImageSet = new Set(topImages);

    // Build flows: owner -> album -> image -> variant
    const ownerNode = stats.image_flow[0]?.owner || 'User';
    nodes.add(ownerNode);

    const albumTotals = new Map<string, number>();
    const imageTotals = new Map<string, number>();

    for (const row of stats.image_flow) {
      const imageNode = row.filename;
      if (!topImageSet.has(imageNode)) continue;

      const albumNode = row.album_slug;
      const variantNode = row.variant || 'original';

      nodes.add(albumNode);
      nodes.add(imageNode);
      nodes.add(variantNode);

      // Store metadata for clickable images
      if (!metadata[imageNode]) {
        metadata[imageNode] = imageIdMap.get(imageNode)!;
      }

      // Owner -> Album
      const ownerToAlbum = `${ownerNode}→${albumNode}`;
      albumTotals.set(ownerToAlbum, (albumTotals.get(ownerToAlbum) || 0) + row.requests);

      // Album -> Image
      const albumToImage = `${albumNode}→${imageNode}`;
      imageTotals.set(albumToImage, (imageTotals.get(albumToImage) || 0) + row.requests);

      // Image -> Variant (direct from data)
      links.push({
        source: imageNode,
        target: variantNode,
        value: row.requests,
      });
    }

    // Add aggregated links
    for (const [key, value] of albumTotals) {
      const [source, target] = key.split('→');
      links.push({ source, target, value });
    }

    for (const [key, value] of imageTotals) {
      const [source, target] = key.split('→');
      links.push({ source, target, value });
    }

    return {
      nodes: Array.from(nodes).map((name) => ({ name })),
      links,
      metadata,
    };
  });

  const title = $derived.by(() => t(m.stats_chart_requestsFlow));
  const top5 = $derived.by(() => t(m.stats_topN_5));
  const top25 = $derived.by(() => t(m.stats_topN_25));
  const top50 = $derived.by(() => t(m.stats_topN_50));
  const top100 = $derived.by(() => t(m.stats_topN_100));
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title flex items-center gap-2">
        <ChartNetwork class="w-5 h-5" />
        {title}
      </h2>

      <div class="join join-horizontal">
        <button
          class="btn btn-sm join-item {topImagesCount === 5 ? 'btn-primary' : ''}"
          onclick={() => (topImagesCount = 5)}
        >
          {top5}
        </button>
        <button
          class="btn btn-sm join-item {topImagesCount === 25 ? 'btn-primary' : ''}"
          onclick={() => (topImagesCount = 25)}
        >
          {top25}
        </button>
        <button
          class="btn btn-sm join-item {topImagesCount === 50 ? 'btn-primary' : ''}"
          onclick={() => (topImagesCount = 50)}
        >
          {top50}
        </button>
        <button
          class="btn btn-sm join-item {topImagesCount === 100 ? 'btn-primary' : ''}"
          onclick={() => (topImagesCount = 100)}
        >
          {top100}
        </button>
      </div>
    </div>

    <SankeyChart data={sankeyData} {loading} imageMetadata={sankeyData.metadata} />
  </div>
</div>
