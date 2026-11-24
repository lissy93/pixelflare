<script lang="ts">
  import { page } from '$app/state';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import TrafficDetail from '$lib/components/stats/TrafficDetail.svelte';
  import { getCountryTimeline } from '$lib/api/client';
  import { getCountryFlag, getCountryName } from '$lib/utils/chart-helpers';
  import { t, m } from '$lib/utils/language';

  // Codes are stored uppercase, so a hand typed lowercase link still finds its country
  const code = $derived((page.params.code ?? '').toUpperCase());
</script>

<PageMeta route="stats" />

<!-- Keyed so moving between two of these pages reloads the stats -->
{#key code}
  <TrafficDetail
    title={getCountryName(code)}
    subtitle={t(m.stats_detail_countrySubtitle)}
    backHref="/app/stats/countries"
    loadTimeline={(days, offset) => getCountryTimeline(days, offset, 1, code)}
  >
    {#snippet icon()}
      <span>{getCountryFlag(code)}</span>
    {/snippet}
  </TrafficDetail>
{/key}
