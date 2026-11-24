<script lang="ts">
  import { page } from '$app/state';
  import { Globe, Link } from '@lucide/svelte';
  import type { UsageStatsResource } from '@pixflare/shared/types';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import TrafficDetail from '$lib/components/stats/TrafficDetail.svelte';
  import { getReferrerTimeline } from '$lib/api/client';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
  import { getReferrerFavicon, groupReferrersByDomain } from '$lib/utils/referrer-helpers';

  const host = $derived(page.params.host ?? '');
  const favicon = $derived(getReferrerFavicon(host));
  // Remembers which favicon failed, so moving to another host gives its icon a go
  let failedFavicon = $state<string | null>(null);

  // Usage stats only hold the top referrer URLs, so a quieter host may have none of its pages
  function hostPages(stats: UsageStatsResource) {
    const groups = groupReferrersByDomain(stats.requests.by_referrer ?? []);
    return groups.find((group) => group.domain === host)?.urls ?? [];
  }
</script>

<PageMeta route="stats" />

<!-- Keyed so moving between two of these pages reloads the stats -->
{#key host}
  <TrafficDetail
    title={host === 'Direct' ? t(m.stats_detail_direct) : host}
    subtitle={t(m.stats_detail_hostSubtitle)}
    backHref="/app/stats/referrers"
    loadTimeline={(days, offset) => getReferrerTimeline(days, offset, 1, host)}
    include={['referrer']}
  >
    {#snippet icon()}
      {#if favicon && favicon !== failedFavicon}
        <img
          src={favicon}
          alt=""
          class="w-7 h-7 rounded-sm"
          onerror={() => (failedFavicon = favicon)}
        />
      {:else}
        <Globe class="w-7 h-7 text-base-content/50" />
      {/if}
    {/snippet}

    {#snippet extra(stats: UsageStatsResource)}
      {@const pages = hostPages(stats)}
      <!-- One URL is just the site itself, which the totals above already cover -->
      {#if pages.length > 1}
        <div class="card bg-base-200 shadow-sm">
          <div class="card-body">
            <h2 class="card-title">
              <Link class="w-5 h-5" />
              {t(m.stats_detail_pages)}
            </h2>
            <p class="text-sm text-base-content/60 mb-2">{t(m.stats_detail_pagesHint)}</p>
            <div class="overflow-x-auto">
              <table class="table table-sm w-full">
                <thead>
                  <tr>
                    <th>{t(m.stats_detail_page)}</th>
                    <th class="text-right">{t(m.stats_table_requests)}</th>
                    <th class="text-right">{t(m.stats_detail_bandwidth)}</th>
                  </tr>
                </thead>
                <tbody>
                  {#each pages as pageUrl (pageUrl.path)}
                    <tr class="hover">
                      <td class="max-w-md truncate" title={pageUrl.url}>{pageUrl.path}</td>
                      <td class="text-right font-mono text-sm">{formatNumber(pageUrl.count)}</td>
                      <td class="text-right font-mono text-sm text-base-content/70">
                        {formatBytes(pageUrl.bandwidth_bytes)}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      {/if}
    {/snippet}
  </TrafficDetail>
{/key}
