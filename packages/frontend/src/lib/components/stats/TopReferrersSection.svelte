<script lang="ts">
  /**
   * TopReferrersSection Component
   *
   * Displays top referrers (sources) driving traffic to images
   * Grouped by domain with expandable URLs
   */

  import { Globe, ChevronDown, ChevronRight, ArrowRight } from '@lucide/svelte';
  import { slide } from 'svelte/transition';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatNumber, formatBytes } from '$lib/utils/format';
  import { groupReferrersByDomain } from '$lib/utils/referrer-helpers';
  import { hostStatsHref } from '$lib/utils/stats-loader';

  const {
    stats,
    days,
    loading = false,
    limit,
    showViewAll = false,
    compact = false,
  }: {
    stats: UsageStatsResource | null;
    days: number;
    loading?: boolean;
    limit?: number;
    showViewAll?: boolean;
    compact?: boolean;
  } = $props();

  const groupedDomains = $derived.by(() => {
    if (!stats?.requests.by_referrer) return [];
    const domains = groupReferrersByDomain(stats.requests.by_referrer);
    return limit ? domains.slice(0, limit) : domains;
  });

  const totalCount = $derived(groupedDomains.reduce((sum, d) => sum + d.total_count, 0) || 1);

  // Track which domains are expanded
  let expandedDomains = $state<Set<string>>(new Set());

  function toggleDomain(domain: string) {
    const newSet = new Set(expandedDomains);
    if (newSet.has(domain)) {
      newSet.delete(domain);
    } else {
      newSet.add(domain);
    }
    expandedDomains = newSet;
  }
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title flex items-center gap-2">
        <Globe class="w-5 h-5" />
        Top Referrers
      </h2>
      {#if showViewAll}
        <a href="/app/stats/referrers" class="btn btn-ghost btn-sm">
          View All
          <ArrowRight class="w-4 h-4" />
        </a>
      {/if}
    </div>

    {#if loading}
      <div class="flex items-center justify-center py-8">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if groupedDomains.length === 0}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <Globe class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No referrer data available yet</p>
        <p class="text-xs mt-1">Referrers will appear as images are accessed</p>
      </div>
    {:else}
      <!-- Desktop: Table -->
      <div class="hidden md:block">
        <table class="table table-sm w-full">
          <thead>
            <tr>
              {#if !compact}
                <th class="w-8"></th>
                <th class="w-12">Rank</th>
              {/if}
              <th>Domain / URL</th>
              <th class="text-right">Requests</th>
              {#if !compact}
                <th class="text-right">Bandwidth</th>
                <th class="w-32">% of Total</th>
              {/if}
            </tr>
          </thead>
          <tbody>
            {#each groupedDomains as domain, index}
              {@const percentage = (domain.total_count / totalCount) * 100}
              {@const isExpanded = expandedDomains.has(domain.domain)}
              {@const hasMultipleUrls = domain.urls.length > 1}

              <!-- Domain Row -->
              <tr class="hover font-medium">
                {#if !compact}
                  <td>
                    {#if hasMultipleUrls}
                      <button
                        onclick={() => toggleDomain(domain.domain)}
                        class="btn btn-ghost btn-xs"
                        title={isExpanded ? 'Collapse' : 'Expand'}
                      >
                        {#if isExpanded}
                          <ChevronDown class="w-3 h-3" />
                        {:else}
                          <ChevronRight class="w-3 h-3" />
                        {/if}
                      </button>
                    {/if}
                  </td>
                  <td class="text-base-content/60">#{index + 1}</td>
                {/if}
                <td>
                  <div class="flex items-center gap-2">
                    {#if domain.is_direct}
                      <Globe class="w-4 h-4 text-success/80 shrink-0" />
                    {:else if domain.display_name === 'localhost'}
                      <Globe class="w-4 h-4 text-info/80 shrink-0" />
                    {:else if domain.favicon_url}
                      <img
                        src={domain.favicon_url}
                        alt=""
                        class="w-4 h-4 rounded-xs shrink-0"
                        onerror={(e) => {
                          const img = e.currentTarget as HTMLImageElement;
                          img.style.display = 'none';
                          img.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                      <Globe class="hidden w-4 h-4 text-warning/80 shrink-0" />
                    {:else}
                      <Globe class="w-4 h-4 text-primary/80 shrink-0" />
                    {/if}
                    <a href={hostStatsHref(domain.domain, days)} class="truncate link link-hover">
                      {domain.display_name}
                    </a>
                    {#if hasMultipleUrls}
                      <span class="badge badge-sm badge-ghost">{domain.urls.length} URLs</span>
                    {/if}
                  </div>
                </td>
                <td class="text-right font-mono text-sm">{formatNumber(domain.total_count)}</td>
                {#if !compact}
                  <td class="text-right font-mono text-sm text-base-content/70">
                    {formatBytes(domain.total_bandwidth)}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <div class="flex-1 bg-base-300 rounded-full h-2 overflow-hidden">
                        <div
                          class="bg-accent h-full rounded-full transition-all"
                          style="width: {percentage}%"
                        ></div>
                      </div>
                      <span class="text-xs text-base-content/60 w-10 text-right">
                        {percentage.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                {/if}
              </tr>

              <!-- Expandable URL Rows -->
              {#if !compact && isExpanded && hasMultipleUrls}
                {#each domain.urls as url}
                  <tr class="bg-base-100/50" transition:slide|local={{ duration: 200 }}>
                    <td colspan="2"></td>
                    <td class="pl-12">
                      <div class="flex items-center gap-2 text-sm text-base-content/70">
                        <span class="text-xs opacity-50">↳</span>
                        <span class="truncate" title={url.url}>{url.path}</span>
                      </div>
                    </td>
                    <td class="text-right font-mono text-xs text-base-content/60">
                      {formatNumber(url.count)}
                    </td>
                    <td class="text-right font-mono text-xs text-base-content/60">
                      {formatBytes(url.bandwidth_bytes)}
                    </td>
                    <td>
                      <div class="flex items-center gap-2">
                        <div class="flex-1 bg-base-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            class="bg-accent/60 h-full rounded-full"
                            style="width: {url.percentage}%"
                          ></div>
                        </div>
                        <span class="text-xs text-base-content/50 w-10 text-right">
                          {url.percentage.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                {/each}
              {/if}
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Mobile: Cards -->
      <div class="md:hidden space-y-3">
        {#each groupedDomains as domain, index}
          {@const percentage = (domain.total_count / totalCount) * 100}
          {@const isExpanded = expandedDomains.has(domain.domain)}
          {@const hasMultipleUrls = domain.urls.length > 1}

          <div class="card bg-base-300 shadow-xs">
            <div class="card-body p-4">
              <!-- Domain Header -->
              <div class="flex items-start justify-between mb-2">
                <div class="flex items-center gap-2 flex-1 min-w-0">
                  <span class="badge badge-sm badge-ghost">#{index + 1}</span>
                  {#if domain.is_direct}
                    <Globe class="w-4 h-4 text-base-content/50 flex-shrink-0" />
                  {:else if domain.favicon_url}
                    <img
                      src={domain.favicon_url}
                      alt=""
                      class="w-4 h-4 rounded-xs flex-shrink-0"
                      onerror={(e) => {
                        const img = e.currentTarget as HTMLImageElement;
                        img.style.display = 'none';
                        img.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                    <Globe class="hidden w-4 h-4 text-base-content/50 flex-shrink-0" />
                  {:else}
                    <Globe class="w-4 h-4 text-base-content/50 flex-shrink-0" />
                  {/if}
                  <a
                    href={hostStatsHref(domain.domain, days)}
                    class="text-sm truncate font-medium link link-hover"
                  >
                    {domain.display_name}
                  </a>
                  {#if hasMultipleUrls}
                    <span class="badge badge-xs badge-ghost">{domain.urls.length}</span>
                  {/if}
                </div>
                {#if hasMultipleUrls}
                  <button onclick={() => toggleDomain(domain.domain)} class="btn btn-ghost btn-xs">
                    {#if isExpanded}
                      <ChevronDown class="w-3 h-3" />
                    {:else}
                      <ChevronRight class="w-3 h-3" />
                    {/if}
                  </button>
                {/if}
              </div>

              <!-- Stats -->
              <div class="grid grid-cols-2 gap-2 text-xs mb-2">
                <div>
                  <span class="text-base-content/60">Requests:</span>
                  <span class="font-mono ml-1">{formatNumber(domain.total_count)}</span>
                </div>
                <div>
                  <span class="text-base-content/60">Bandwidth:</span>
                  <span class="font-mono ml-1">{formatBytes(domain.total_bandwidth)}</span>
                </div>
              </div>

              <!-- Progress Bar -->
              <div class="flex items-center gap-2">
                <div class="flex-1 bg-base-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-accent h-full rounded-full transition-all"
                    style="width: {percentage}%"
                  ></div>
                </div>
                <span class="text-xs text-base-content/60">
                  {percentage.toFixed(0)}%
                </span>
              </div>

              <!-- Expanded URLs -->
              {#if isExpanded && hasMultipleUrls}
                <div
                  class="mt-3 pt-3 border-t border-base-content/10 space-y-2"
                  transition:slide|local={{ duration: 200 }}
                >
                  {#each domain.urls as url}
                    <div class="pl-2 border-l-2 border-base-content/20">
                      <div class="text-xs text-base-content/70 truncate mb-1" title={url.url}>
                        {url.path}
                      </div>
                      <div class="flex items-center gap-2 text-xs text-base-content/60">
                        <span class="font-mono">{formatNumber(url.count)}</span>
                        <div class="flex-1 bg-base-200 rounded-full h-1 overflow-hidden">
                          <div
                            class="bg-accent/60 h-full rounded-full"
                            style="width: {url.percentage}%"
                          ></div>
                        </div>
                        <span>{url.percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
