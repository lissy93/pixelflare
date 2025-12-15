<script lang="ts">
  import { TriangleAlert } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    current: number;
    limit: number | null;
    plan: string;
    percentage: number;
  }

  const { current, limit, plan, percentage }: Props = $props();

  // Format number with commas
  function formatNumber(num: number): string {
    return num.toLocaleString();
  }

  // Calculate remaining images
  const remaining = limit ? Math.max(0, limit - current) : 0;
</script>

<div class="alert alert-warning shadow-lg">
  <TriangleAlert class="w-6 h-6" />
  <div>
    <h3 class="font-bold">{t(m.usage_limit_alert_title)}</h3>
    <div class="text-sm">
      {t(m.usage_limit_alert_message, {
        percentage: percentage.toFixed(1),
        current: formatNumber(current),
        limit: limit ? formatNumber(limit) : '∞',
        remaining: formatNumber(remaining),
        plan,
      })}
    </div>
  </div>
  <a href="/app/settings/usage" class="btn btn-sm btn-ghost"
    >{t(m.usage_limit_alert_view_details)}</a
  >
</div>
