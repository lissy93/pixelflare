<script lang="ts">
  import { Trash2, TriangleAlert } from 'lucide-svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
  import { t, m } from '$lib/utils/language';
</script>

<div id="account-danger" class="card bg-base-200 border-2 border-error/20">
  <div class="card-body">
    <h3 class="card-title text-lg text-error">
      <TriangleAlert class="w-5 h-5" />
      {t(m.settings_account_dangerZone)}
    </h3>
    <p class="text-sm text-base-content/70">{t(m.settings_account_dangerZone_description)}</p>

    <div class="divider"></div>

    <div>
      <h4 class="font-medium mb-2">{t(m.settings_account_deleteAccount)}</h4>
      <p class="text-sm opacity-70 mb-4">
        {t(m.settings_account_deleteAccount_description)}
      </p>

      <button class="btn btn-error btn-outline" disabled>
        <Trash2 class="w-4 h-4" />
        {t(m.settings_account_deleteAccount)}
      </button>

      <ComingSoonAlert type="warning" message={t(m.settings_account_delete_admin)} />
    </div>
  </div>
</div>
