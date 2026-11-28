<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import {
    Database,
    Globe2,
    Download,
    FileSearch,
    ArrowLeftRight,
    Lock,
    Code2,
    Settings,
    Server,
    ShieldCheck,
    FolderSync,
  } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import '$lib/styles/card-base.css';

  const features = [
    {
      icon: FolderSync,
      title: t(m.home_data_ownership_automated_backups_title),
      description: t(m.home_data_ownership_automated_backups_description),
    },
    {
      icon: Globe2,
      title: t(m.home_data_ownership_custom_domains_title),
      description: t(m.home_data_ownership_custom_domains_description),
    },
    {
      icon: Settings,
      title: t(m.home_data_ownership_complete_control_title),
      description: t(m.home_data_ownership_complete_control_description),
    },
    {
      icon: ArrowLeftRight,
      title: t(m.home_data_ownership_zero_lock_in_title),
      description: t(m.home_data_ownership_zero_lock_in_description),
    },
    {
      icon: Server,
      title: t(m.home_data_ownership_self_hostable_title),
      description: t(m.home_data_ownership_self_hostable_description),
    },
    {
      icon: Download,
      title: t(m.home_data_ownership_easy_export_title),
      description: t(m.home_data_ownership_easy_export_description),
    },
    {
      icon: Lock,
      title: t(m.home_data_ownership_encryption_options_title),
      description: t(m.home_data_ownership_encryption_options_description),
    },
    {
      icon: FileSearch,
      title: t(m.home_data_ownership_full_audit_logs_title),
      description: t(m.home_data_ownership_full_audit_logs_description),
    },
    {
      icon: ShieldCheck,
      title: t(m.home_data_ownership_privacy_first_title),
      description: t(m.home_data_ownership_privacy_first_description),
    },
    {
      icon: Code2,
      title: t(m.home_data_ownership_open_source_title),
      description: t(m.home_data_ownership_open_source_description),
    },
  ];
</script>

<section
  id="data-ownership"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 rounded-full mb-3">
          <Database size={14} class="text-purple-500" />
          <span class="text-xs font-medium text-purple-500 uppercase tracking-wider">
            {t(m.home_data_ownership_badge)}
          </span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          {t(m.home_data_ownership_title_prefix)}
          <span class="text-purple-500">{t(m.home_data_ownership_title_highlight)}</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          {t(m.home_data_ownership_subtitle)}
        </p>
      </div>

      <!-- Main Card with Feature List -->
      <div
        class="card-base bg-base-100/80 backdrop-blur border border-base-300/50 opacity-0"
        use:scrollReveal={{ duration: 600, delay: 100 }}
      >
        <div class="card-body p-8">
          <div class="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
            {#each features as feature, i}
              {@const Icon = feature.icon}
              <div
                class="flex items-start gap-3 opacity-0"
                use:scrollReveal={{ duration: 500, delay: 100 + i * 40 }}
              >
                <div class="p-2.5 rounded-lg bg-purple-500/10 text-purple-500 mt-0.5">
                  <Icon size={20} />
                </div>
                <div class="flex-1">
                  <h3 class="font-semibold text-sm mb-1">{feature.title}</h3>
                  <p class="text-xs text-base-content/60 leading-relaxed">{feature.description}</p>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  /* Component-specific styles only */
</style>
