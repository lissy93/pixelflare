<script lang="ts">
  /**
   * PeriodSelector Component
   *
   * Reusable period selector for stats pages (7/30/90 days).
   */

  import { t, m } from '$lib/utils/language';

  // Cannot separate $bindable props from regular props in $props()
  let {
    selectedPeriod = $bindable(30),
    size = 'sm', // eslint-disable-line prefer-const
    class: className = '', // eslint-disable-line prefer-const
  }: {
    selectedPeriod?: number;
    size?: 'xs' | 'sm' | 'md';
    class?: string;
  } = $props();

  const periods = [
    { value: 7, messageKey: m.stats_period_days7 },
    { value: 30, messageKey: m.stats_period_days30 },
    { value: 90, messageKey: m.stats_period_days90 },
  ];
</script>

<div class="join join-horizontal {className}">
  {#each periods as period}
    <button
      class="btn btn-{size} join-item {selectedPeriod === period.value ? 'btn-primary' : ''}"
      onclick={() => (selectedPeriod = period.value)}
    >
      {t(period.messageKey)}
    </button>
  {/each}
</div>
