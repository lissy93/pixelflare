<script lang="ts">
  import { Upload, FolderOpen, Search, Settings, BarChart3, FileCode } from '@lucide/svelte';
  import { LINKS } from '@pixflare/config';
  import CtaStrip from '$lib/components/home/CtaStrip.svelte';
  import FeaturePicker, { type PickerItem } from '$lib/components/home/FeaturePicker.svelte';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import { t, m } from '$lib/utils/language';

  interface Operation extends PickerItem {
    request: string;
    response?: string;
  }

  const API = `${LINKS.homepage}/api/v1`;
  const AUTH = '-H "Authorization: Bearer YOUR_API_KEY"';
  const JSON_HEADER = '-H "Content-Type: application/json"';

  const operations: Operation[] = [
    {
      icon: Upload,
      title: t(m.home_api_feature_upload_title),
      description: t(m.home_api_feature_upload_description),
      request: `curl -X POST ${API}/images \\
  ${AUTH} \\
  -F "file=@photo.jpg" \\
  -F "album=vacation" \\
  -F "privacy=public"`,
      response: `{
  "success": true,
  "data": {
    "id": "abc123",
    "url": "https://cdn.example.com/i/abc123"
  }
}`,
    },
    {
      icon: FolderOpen,
      title: t(m.home_api_feature_manage_title),
      description: t(m.home_api_feature_manage_description),
      request: `curl -X PATCH ${API}/images/abc123 \\
  ${AUTH} \\
  ${JSON_HEADER} \\
  -d '{
    "album": "family-photos",
    "tags": ["summer", "beach"],
    "favorite": true
  }'`,
    },
    {
      icon: Search,
      title: t(m.home_api_feature_search_title),
      description: t(m.home_api_feature_search_description),
      request: `curl ${API}/images/search \\
  ${AUTH} \\
  -G -d "q=beach sunset" \\
     -d "tags=vacation" \\
     -d "limit=20"`,
      response: `{
  "results": [
    {"id": "abc123", "score": 0.95},
    {"id": "def456", "score": 0.87}
  ]
}`,
    },
    {
      icon: Settings,
      title: t(m.home_api_feature_settings_title),
      description: t(m.home_api_feature_settings_description),
      request: `curl -X PUT ${API}/settings \\
  ${AUTH} \\
  ${JSON_HEADER} \\
  -d '{
    "customDomain": "cdn.example.com",
    "backupSchedule": "daily",
    "maxStorage": "100GB"
  }'`,
    },
    {
      icon: BarChart3,
      title: t(m.home_api_feature_analytics_title),
      description: t(m.home_api_feature_analytics_description),
      request: `curl ${API}/analytics \\
  ${AUTH} \\
  -G -d "period=7d" \\
     -d "metric=bandwidth"`,
      response: `{
  "totalViews": 15420,
  "bandwidth": "2.4 GB",
  "topRegions": ["US", "GB", "DE"]
}`,
    },
  ];
</script>

<section id="api" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead num="05" tab={t(m.home_api_badge)} subtitle={t(m.home_api_subtitle)}>
      {#snippet title()}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html t(m.home_api_title, {
          restApi: `<span class="pf-hl">${t(m.home_api_title_rest_api)}</span>`,
        })}
      {/snippet}
    </StepHead>

    <FeaturePicker
      items={operations}
      pickerLabel={t(m.home_api_features_heading)}
      previewLabel={t(m.home_api_example_request_heading)}
    >
      {#snippet preview(op)}
        <div class="sample">
          <div class="label">{t(m.home_api_request_label)}</div>
          <pre class="pf-code"><code>{op.request}</code></pre>
          {#if op.response}
            <div class="label">{t(m.home_api_response_label)}</div>
            <pre class="pf-code"><code>{op.response}</code></pre>
          {/if}
        </div>
      {/snippet}
    </FeaturePicker>

    <CtaStrip
      title={t(m.home_api_cta_title)}
      description={t(m.home_api_cta_description)}
      href={LINKS.api_spec}
      label={t(m.home_api_cta_button)}
      icon={FileCode}
    />
  </div>
</section>

<style>
  .sample {
    display: grid;
    align-content: start;
    gap: 0.5rem;
    padding: 0.5rem 1.25rem 1.25rem;
  }

  .label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--pf-paper-muted);
    margin-top: 0.4rem;
  }

  .label:first-child {
    margin-top: 0;
  }
</style>
