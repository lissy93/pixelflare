<script lang="ts">
  import { ExternalLink } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    baseUrl: string;
    standalone?: boolean;
  }

  const { baseUrl, standalone = false }: Props = $props();

  const openApiUrl = $derived(`${baseUrl}/v1/openapi.json`);
  const scalarUrl = $derived(`https://client.scalar.com/?url=${encodeURIComponent(openApiUrl)}`);
</script>

<div class="card bg-base-200 space-y-3" class:p-4={!standalone}>
  <p>
    {t(m.api_keys_description)}
  </p>

  <div class="bg-base-300 p-3 rounded-lg flex gap-2">
    <p class="text-sm font-medium mb-1">{t(m.api_keys_base_url)}</p>
    <a href={baseUrl} class="text-primary font-mono text-sm"><code>{baseUrl}</code></a>
  </div>

  <div class="hidden">
    <h3 class="font-semibold mb-2">{t(m.apiKeys_getStarted)}</h3>
    <ol class="list-decimal list-inside space-y-1 text-sm">
      <li>
        {t(m.apiKeys_generateKey)}
        <a href="/app/settings/api-keys" class:text-primary={standalone}>
          {t(m.apiKeys_newApiKey)}
        </a>
        {t(m.apiKeys_withScopes)}
      </li>
      <li>
        <span>{t(m.apiKeys_importThe)}</span>
        <a
          href={openApiUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary inline-flex items-center gap-1 hover:underline"
        >
          {t(m.apiKeys_openApiSchema)}
          <ExternalLink class="w-3 h-3" />
        </a>
        <span>{t(m.apiKeys_intoClient)}</span>
        <a
          href={scalarUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary inline-flex items-center gap-1 hover:underline"
        >
          {t(m.apiKeys_liveExplorer)}
          <ExternalLink class="w-3 h-3" />
        </a>
      </li>
    </ol>
  </div>
</div>
