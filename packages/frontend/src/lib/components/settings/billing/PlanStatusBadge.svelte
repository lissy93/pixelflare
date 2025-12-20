<script lang="ts">
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: string | null;
  }

  const { status }: Props = $props();

  const badgeClass = $derived(() => {
    switch (status) {
      case 'active':
        return 'badge-success';
      case 'past_due':
        return 'badge-error';
      case 'canceled':
        return 'badge-ghost';
      case 'trialing':
        return 'badge-info';
      default:
        return 'badge-ghost';
    }
  });

  const label = $derived(() => {
    switch (status) {
      case 'active':
        return t(m.billing_status_active);
      case 'past_due':
        return t(m.billing_status_past_due);
      case 'canceled':
        return t(m.billing_status_canceled);
      case 'trialing':
        return t(m.billing_status_trialing);
      default:
        return status || '';
    }
  });
</script>

{#if status}
  <span class="badge badge-sm {badgeClass()}">{label()}</span>
{/if}
