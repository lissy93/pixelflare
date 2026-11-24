<script lang="ts">
  /**
   * TopCountriesSection Component
   *
   * Displays top countries driving traffic with flags and stats
   */

  import { Globe, MapPin } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import { formatNumber } from '$lib/utils/format';
  import { getCountryName, getCountryFlag } from '$lib/utils/chart-helpers';
  import { countryStatsHref } from '$lib/utils/stats-loader';

  const {
    stats,
    days,
    loading = false,
    limit,
    showViewAll = false,
  }: {
    stats: UsageStatsResource | null;
    days: number;
    loading?: boolean;
    limit?: number;
    showViewAll?: boolean;
  } = $props();

  // Transform by_country object to sorted array
  const countriesData = $derived.by(() => {
    if (!stats?.requests.by_country) return [];

    const entries = Object.entries(stats.requests.by_country).map(([code, count]) => ({
      code,
      count,
      name: getCountryName(code),
      flag: getCountryFlag(code),
    }));

    const sorted = entries.sort((a, b) => b.count - a.count);
    return limit ? sorted.slice(0, limit) : sorted;
  });

  const maxCount = $derived(countriesData.length > 0 ? countriesData[0].count : 1);
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title flex items-center gap-2">
        <MapPin class="w-5 h-5" />
        Top Countries
      </h2>
      {#if showViewAll}
        <a href="/app/stats/countries" class="btn btn-ghost btn-sm">
          View All
          <Globe class="w-4 h-4" />
        </a>
      {/if}
    </div>

    {#if loading}
      <div class="flex items-center justify-center py-8">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if countriesData.length === 0}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <Globe class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No geographic data available yet</p>
        <p class="text-xs mt-1">Country data will appear as images are accessed</p>
      </div>
    {:else}
      <!-- Desktop: Table -->
      <div class="hidden md:block">
        <table class="table table-sm w-full">
          <thead>
            <tr>
              <th class="w-12">Rank</th>
              <th>Country</th>
              <th class="text-right">Requests</th>
              <th class="w-32">% of Total</th>
            </tr>
          </thead>
          <tbody>
            {#each countriesData as country, index}
              {@const percentage = (country.count / maxCount) * 100}

              <tr class="hover">
                <td class="text-base-content/60">#{index + 1}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <span class="text-lg">{country.flag}</span>
                    <a href={countryStatsHref(country.code, days)} class="truncate link link-hover">
                      {country.name}
                    </a>
                  </div>
                </td>
                <td class="text-right font-mono text-sm">{formatNumber(country.count)}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <div class="flex-1 bg-base-300 rounded-full h-2 overflow-hidden">
                      <div
                        class="bg-primary h-full rounded-full transition-all"
                        style="width: {percentage}%"
                      ></div>
                    </div>
                    <span class="text-xs text-base-content/60 w-10 text-right">
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Mobile: Cards -->
      <div class="md:hidden space-y-3">
        {#each countriesData as country, index}
          {@const percentage = (country.count / maxCount) * 100}

          <div class="card bg-base-300 shadow-xs">
            <div class="card-body p-4">
              <!-- Country Header -->
              <div class="flex items-start justify-between mb-2">
                <div class="flex items-center gap-2 flex-1 min-w-0">
                  <span class="badge badge-sm badge-ghost">#{index + 1}</span>
                  <span class="text-lg flex-shrink-0">{country.flag}</span>
                  <a
                    href={countryStatsHref(country.code, days)}
                    class="text-sm truncate font-medium link link-hover"
                  >
                    {country.name}
                  </a>
                </div>
              </div>

              <!-- Stats -->
              <div class="grid grid-cols-1 gap-2 text-xs mb-2">
                <div>
                  <span class="text-base-content/60">Requests:</span>
                  <span class="font-mono ml-1">{formatNumber(country.count)}</span>
                </div>
              </div>

              <!-- Progress Bar -->
              <div class="flex items-center gap-2">
                <div class="flex-1 bg-base-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-primary h-full rounded-full transition-all"
                    style="width: {percentage}%"
                  ></div>
                </div>
                <span class="text-xs text-base-content/60">
                  {percentage.toFixed(0)}%
                </span>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
