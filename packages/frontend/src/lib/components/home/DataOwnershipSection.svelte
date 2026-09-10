<script lang="ts">
  import {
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
  import StepHead from '$lib/components/home/StepHead.svelte';
  import { t, m } from '$lib/utils/language';

  const guarantees = [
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

<section id="data-ownership" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead
      num="04"
      tab={t(m.home_data_ownership_badge)}
      subtitle={t(m.home_data_ownership_subtitle)}
    >
      {#snippet title()}
        {t(m.home_data_ownership_title_prefix)}
        <span class="pf-hl">{t(m.home_data_ownership_title_highlight)}</span>
      {/snippet}
    </StepHead>

    <div class="pf-cells checklist">
      {#each guarantees as item (item.title)}
        {@const Icon = item.icon}
        <div class="pf-cell row">
          <span class="pf-icon pf-icon--yellow"><Icon size={18} strokeWidth={2.25} /></span>
          <div>
            <h3 class="pf-cell-title">{item.title}</h3>
            <p class="pf-cell-text">{item.description}</p>
          </div>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .checklist {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .row {
    display: flex;
    gap: 0.9rem;
    align-items: flex-start;
  }

  .row .pf-cell-title {
    margin-bottom: 0.2rem;
  }

  @media (max-width: 700px) {
    .checklist {
      grid-template-columns: 1fr;
    }
  }
</style>
