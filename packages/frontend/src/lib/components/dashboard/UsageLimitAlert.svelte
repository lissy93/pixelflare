<script lang="ts">
  import { TriangleAlert } from 'lucide-svelte';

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
    <h3 class="font-bold">Approaching Upload Limit</h3>
    <div class="text-sm">
      You've used {percentage.toFixed(1)}% of your upload quota ({formatNumber(current)}/{limit
        ? formatNumber(limit)
        : '∞'}
      images). You have {formatNumber(remaining)} images remaining on the {plan} plan.
    </div>
  </div>
  <a href="/app/settings/usage" class="btn btn-sm btn-ghost">View Usage Details</a>
</div>
