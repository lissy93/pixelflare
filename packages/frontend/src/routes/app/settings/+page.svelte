<script lang="ts">
  import { t, m } from '$lib/utils/language';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { SETTINGS_ROUTES } from '$lib/config/settings-routes';

  const title = $derived.by(() => t(m.settings_title));
</script>

<PageMeta route="settings" />

<div class="space-y-6">
  <div>
    <h1 class="text-3xl font-bold">{title}</h1>
    <p class="text-base-content/70 mt-2">Manage your account settings and preferences</p>
  </div>

  <div class="grid gap-4 sm:grid-cols-2">
    {#each SETTINGS_ROUTES as section}
      {@const IconComponent = section.icon}
      <a
        href={section.href}
        class="card bg-base-200 hover:bg-base-300 transition-colors duration-200 cursor-pointer"
      >
        <div class="card-body">
          <div class="flex items-start gap-4">
            <div class="p-3 rounded-lg bg-primary/10">
              <IconComponent class="w-6 h-6 text-primary" />
            </div>
            <div class="flex-1">
              <h2 class="card-title text-lg">{t(section.titleKey)}</h2>
              <p class="text-sm text-base-content/70 mt-1">{t(section.descriptionKey)}</p>
            </div>
          </div>
        </div>
      </a>
    {/each}
  </div>
</div>
