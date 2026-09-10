<script lang="ts">
  import { Upload, FolderTree, Search, Image, BarChart2, ShieldCheck } from '@lucide/svelte';
  import FeaturePicker, { type PickerItem } from '$lib/components/home/FeaturePicker.svelte';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import UiSketch, { type SketchKind } from '$lib/components/home/UiSketch.svelte';
  import { t, m } from '$lib/utils/language';

  interface Feature extends PickerItem {
    kind: SketchKind;
  }

  const features: Feature[] = [
    {
      icon: Upload,
      title: t(m.home_web_ui_seamless_uploads_title),
      description: t(m.home_web_ui_seamless_uploads_description),
      kind: 'upload',
    },
    {
      icon: FolderTree,
      title: t(m.home_web_ui_powerful_organization_title),
      description: t(m.home_web_ui_powerful_organization_description),
      kind: 'organize',
    },
    {
      icon: Search,
      title: t(m.home_web_ui_ai_powered_search_title),
      description: t(m.home_web_ui_ai_powered_search_description),
      kind: 'search',
    },
    {
      icon: Image,
      title: t(m.home_web_ui_beautiful_viewer_title),
      description: t(m.home_web_ui_beautiful_viewer_description),
      kind: 'viewer',
    },
    {
      icon: BarChart2,
      title: t(m.home_web_ui_real_time_analytics_title),
      description: t(m.home_web_ui_real_time_analytics_description),
      kind: 'analytics',
    },
    {
      icon: ShieldCheck,
      title: t(m.home_web_ui_secure_sharing_title),
      description: t(m.home_web_ui_secure_sharing_description),
      kind: 'sharing',
    },
  ];
</script>

<section id="web-ui" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead num="02" tab={t(m.home_web_ui_badge)} subtitle={t(m.home_web_ui_subtitle)}>
      {#snippet title()}
        {t(m.home_web_ui_title_prefix)}
        <span class="pf-hl">{t(m.home_web_ui_title_highlight)}</span>
      {/snippet}
    </StepHead>

    <FeaturePicker
      items={features}
      pickerLabel={t(m.home_web_ui_key_features)}
      previewLabel={t(m.home_web_ui_preview)}
    >
      {#snippet preview(feature)}
        <UiSketch kind={feature.kind} />
      {/snippet}
    </FeaturePicker>
  </div>
</section>
