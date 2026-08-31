<script lang="ts">
  import { Trash2, TriangleAlert, ArrowRight } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
</script>

<div id="account-danger" class="card bg-base-200 border-2 border-error/20">
  <div class="card-body">
    <h3 class="card-title text-lg text-error">
      <TriangleAlert class="w-5 h-5" />
      {t(m.settings_account_dangerZone)}
    </h3>
    <p class="text-sm text-base-content/70">
      Manage data deletion and account closure. Use Deletion Tools to safely remove your content or
      permanently close your account.
    </p>

    <div class="divider"></div>

    <div>
      <h4 class="font-medium mb-2">Deletion Tools</h4>
      <p class="text-sm opacity-70 mb-4">
        Access tools to delete images, manage your data, or permanently close your account.
      </p>

      <a href="/app/settings/deletion-tools" class="btn btn-error btn-outline gap-2">
        <Trash2 class="w-4 h-4" />
        Go to Deletion Tools
        <ArrowRight class="w-4 h-4" />
      </a>
    </div>
  </div>
</div>
