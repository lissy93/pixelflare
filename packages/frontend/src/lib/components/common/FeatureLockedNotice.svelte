<script lang="ts">
  import { Lock } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    featureName: string;
  }

  const { featureName }: Props = $props();
</script>

<div class="alert alert-warning">
  <Lock class="h-6 w-6 shrink-0" />
  <div class="flex-1">
    <h3 class="font-bold">{featureName} {t(m.feature_locked_requires_upgrade)}</h3>
    <div class="text-sm mt-1">
      {t(m.feature_locked_description)}
    </div>
    <div class="mt-3">
      <a href="/app/settings/billing" class="btn btn-sm btn-primary">
        {t(m.feature_locked_upgrade_button)}
      </a>
    </div>
  </div>
</div>
