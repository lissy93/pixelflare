<script lang="ts">
  import type { UsageLimitInfo } from '@pixflare/shared/types';
  import { TriangleAlert, CheckCircle } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import { formatNumber } from '$lib/utils/format';

  interface Props {
    limitInfo: UsageLimitInfo;
    loading?: boolean;
  }

  const { limitInfo, loading = false }: Props = $props();

  const progressClass = $derived(() => {
    if (limitInfo.percentage >= 95) return 'progress-error';
    if (limitInfo.percentage >= 80) return 'progress-warning';
    return 'progress-primary';
  });

  const remaining = $derived(() => {
    if (!limitInfo.limit) return '∞';
    const diff = limitInfo.limit - limitInfo.current;
    return diff > 0 ? formatNumber(diff) : 0;
  });
</script>

{#if loading}
  <div class="flex items-center justify-center py-8">
    <span class="loading loading-spinner loading-lg"></span>
  </div>
{:else}
  <div class="space-y-4">
    <div>
      <div class="flex justify-between text-sm mb-2">
        <span>
          {t(m.settings_usage_percentage_used, { percentage: limitInfo.percentage.toFixed(1) })}
        </span>
        <span class="badge badge-sm capitalize">
          {t(m.settings_usage_plan_badge, { plan: limitInfo.plan })}
        </span>
      </div>
      <progress
        class="progress {progressClass()} w-full"
        value={limitInfo.current}
        max={limitInfo.limit || 100}
      ></progress>
    </div>

    {#if limitInfo.percentage >= 100}
      <div class="alert alert-error">
        <TriangleAlert class="w-5 h-5" />
        <span>{t(m.settings_usage_limit_reached)}</span>
      </div>
    {:else if limitInfo.percentage >= 80}
      <div class="alert alert-warning">
        <TriangleAlert class="w-5 h-5" />
        <span>
          {t(m.settings_usage_approaching_limit, { remaining: remaining() })}
        </span>
      </div>
    {:else}
      <div class="alert alert-success alert-soft">
        <CheckCircle class="w-5 h-5" />
        <span>
          {t(m.settings_usage_within_limits, { remaining: remaining() })}
        </span>
      </div>
    {/if}
  </div>
{/if}
