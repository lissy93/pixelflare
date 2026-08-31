<script lang="ts">
  import { Zap, TrendingDown, AlertCircle } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatBytes } from '$lib/utils/format';
  import { formatCompactNumber } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';

  const {
    stats,
    loading: _loading = false,
  }: { stats: UsageStatsResource | null; loading?: boolean } = $props();

  const efficiencyMetrics = $derived.by(() => {
    if (!stats?.bandwidth.by_variant_by_day || !stats?.image_flow) return null;

    let totalBandwidth = 0;
    const variantBandwidth = new Map<string, number>();

    for (const item of stats.bandwidth.by_variant_by_day) {
      totalBandwidth += item.bytes;
      const variant = item.variant || 'original';
      variantBandwidth.set(variant, (variantBandwidth.get(variant) || 0) + item.bytes);
    }

    const originalBandwidth = variantBandwidth.get('original') || 0;
    const originalRequests = stats.image_flow
      .filter((row) => !row.variant || row.variant === 'original')
      .reduce((sum, row) => sum + row.requests, 0);

    const avgOriginalBytes = originalRequests > 0 ? originalBandwidth / originalRequests : 0;
    const hypotheticalBandwidth = avgOriginalBytes * stats.requests.total_count;
    const bytesSaved = hypotheticalBandwidth - totalBandwidth;
    const savingsPercent =
      hypotheticalBandwidth > 0 ? (bytesSaved / hypotheticalBandwidth) * 100 : 0;

    return { totalBandwidth, hypotheticalBandwidth, bytesSaved, savingsPercent, avgOriginalBytes };
  });

  const optimizationOpportunities = $derived.by(() => {
    if (!stats?.image_flow || !efficiencyMetrics) return [];

    const imageStats = new Map();
    const OPTIMIZATION_FACTOR = 0.7;

    for (const row of stats.image_flow) {
      const isOriginal = !row.variant || row.variant === 'original';
      const existing = imageStats.get(row.image_id);

      if (!existing) {
        imageStats.set(row.image_id, {
          imageId: row.image_id,
          filename: row.filename,
          album: row.album_slug,
          originalRequests: isOriginal ? row.requests : 0,
          totalRequests: row.requests,
        });
      } else {
        if (isOriginal) existing.originalRequests += row.requests;
        existing.totalRequests += row.requests;
      }
    }

    return Array.from(imageStats.values())
      .map((img) => ({
        ...img,
        potentialSavings:
          img.originalRequests * efficiencyMetrics.avgOriginalBytes * OPTIMIZATION_FACTOR,
      }))
      .filter((img) => img.originalRequests >= 100)
      .sort((a, b) => b.potentialSavings - a.potentialSavings)
      .slice(0, 5);
  });

  const roundedSavings = $derived(
    efficiencyMetrics ? Math.round(efficiencyMetrics.savingsPercent) : 0
  );
  const totalOriginalReqs = $derived(
    optimizationOpportunities.reduce((sum, img) => sum + img.originalRequests, 0)
  );
  const optimizedReqs = $derived((stats?.requests.total_count || 0) - totalOriginalReqs);
  const totalPotentialSavings = $derived(
    optimizationOpportunities.reduce((sum, img) => sum + img.potentialSavings, 0)
  );

  // Translations
  const title = $derived.by(() => t(m.stats_chart_bandwidthEfficiency));
  const noData = $derived.by(() => t(m.stats_empty_noBandwidthData));
  const efficiencyScore = $derived.by(() => t(m.stats_efficiency_score));
  const efficiencyScoreDesc = $derived.by(() => t(m.stats_efficiency_scoreDescription));
  const bandwidthSaved = $derived.by(() => t(m.stats_efficiency_saved));
  const requestsOptimized = $derived.by(() => t(m.stats_efficiency_optimized));
  const requestsOptimizedDesc = $derived.by(() => t(m.stats_efficiency_optimizedDescription));
  const opportunitiesTitle = $derived.by(() => t(m.stats_efficiency_opportunities_title));
  const opportunitiesDesc = $derived.by(() => t(m.stats_efficiency_opportunities_description));
  const imageLabel = $derived.by(() => t(m.stats_table_image));
  const requestsLabel = $derived.by(() => t(m.stats_table_requests));
  const percentOriginal = $derived.by(() => t(m.stats_table_percentOriginal));
  const savingsLabel = $derived.by(() => t(m.stats_table_savings));
  const recommendationTitle = $derived.by(() => t(m.stats_efficiency_recommendation_title));
  const recommendationDesc = $derived.by(() =>
    t(m.stats_efficiency_recommendation_description, { example: '/w800' })
  );
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title flex items-center gap-2 mb-4">
      <Zap class="w-5 h-5" />
      {title}
    </h2>

    {#if !efficiencyMetrics}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">{noData}</p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <div class="stat bg-base-100 rounded-lg p-4">
          <div class="stat-figure text-success hidden sm:block">
            <div
              class="radial-progress text-success"
              style="--value:{roundedSavings}; --size:3.5rem; --thickness:0.35rem"
            >
              <span class="text-xs">{roundedSavings}%</span>
            </div>
          </div>
          <div class="stat-title text-sm">{efficiencyScore}</div>
          <div class="stat-value text-success text-2xl sm:text-3xl">{roundedSavings}%</div>
          <div class="stat-desc text-xs">{efficiencyScoreDesc}</div>
        </div>

        <div class="stat bg-base-100 rounded-lg p-4">
          <div class="stat-figure text-primary hidden sm:block">
            <TrendingDown class="w-7 h-7" />
          </div>
          <div class="stat-title text-sm">{bandwidthSaved}</div>
          <div class="stat-value text-primary text-2xl sm:text-3xl">
            {formatBytes(efficiencyMetrics.bytesSaved)}
          </div>
          <div class="stat-desc text-xs hidden sm:block">
            {formatBytes(efficiencyMetrics.totalBandwidth)} vs {formatBytes(
              efficiencyMetrics.hypotheticalBandwidth
            )}
          </div>
        </div>

        <div class="stat bg-base-100 rounded-lg p-4">
          <div class="stat-figure text-info hidden sm:block">
            <div class="text-3xl font-bold">
              {Math.round((optimizedReqs / (stats?.requests.total_count || 1)) * 100)}%
            </div>
          </div>
          <div class="stat-title text-sm">{requestsOptimized}</div>
          <div class="stat-value text-info text-2xl sm:text-3xl">
            {formatCompactNumber(optimizedReqs)}
          </div>
          <div class="stat-desc text-xs">{requestsOptimizedDesc}</div>
        </div>
      </div>

      {#if optimizationOpportunities.length > 0}
        <div class="divider"></div>

        <h3 class="text-base sm:text-lg font-semibold flex items-center gap-2 mb-2 sm:mb-3">
          <AlertCircle class="w-5 h-5 text-warning" />
          {opportunitiesTitle}
        </h3>
        <p class="text-xs sm:text-sm text-base-content/60 mb-4">
          {opportunitiesDesc}
        </p>

        <div class="overflow-x-auto">
          <table class="table table-sm table-zebra">
            <thead>
              <tr>
                <th class="text-xs sm:text-sm">{imageLabel}</th>
                <th class="text-right text-xs sm:text-sm hidden sm:table-cell">{requestsLabel}</th>
                <th class="text-right text-xs sm:text-sm">{percentOriginal}</th>
                <th class="text-right text-xs sm:text-sm">{savingsLabel}</th>
              </tr>
            </thead>
            <tbody>
              {#each optimizationOpportunities as opp (opp.imageId)}
                <tr>
                  <td class="max-w-[150px] sm:max-w-xs">
                    <div class="flex flex-col gap-0.5">
                      <a
                        href="/app/albums/{opp.album}/{opp.filename}"
                        class="font-medium hover:underline truncate text-xs sm:text-sm"
                        title={opp.filename}
                      >
                        {opp.filename}
                      </a>
                      <a
                        href="/app/albums/{opp.album}"
                        class="text-[10px] sm:text-xs opacity-60 hover:underline"
                      >
                        {opp.album}
                      </a>
                    </div>
                  </td>
                  <td class="text-right tabular-nums text-xs sm:text-sm hidden sm:table-cell">
                    {formatCompactNumber(opp.originalRequests)}
                  </td>
                  <td class="text-right">
                    <span class="badge badge-warning badge-xs sm:badge-sm">
                      {Math.round((opp.originalRequests / opp.totalRequests) * 100)}%
                    </span>
                  </td>
                  <td class="text-right tabular-nums text-success font-semibold text-xs sm:text-sm">
                    {formatBytes(opp.potentialSavings)}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>

        <div class="alert alert-info mt-4 py-3 sm:py-4">
          <AlertCircle class="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
          <div class="text-xs sm:text-sm">
            <div class="font-semibold mb-1">{recommendationTitle}</div>
            <div>
              {recommendationDesc}
              Total potential savings: <strong>{formatBytes(totalPotentialSavings)}</strong>
            </div>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>
