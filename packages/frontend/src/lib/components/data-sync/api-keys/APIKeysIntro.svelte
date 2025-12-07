<script lang="ts">
  import { ExternalLink } from 'lucide-svelte';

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
    Pixelflare ships with an API, enabling you to upload and manage your images and data
    programmatically, from within your own apps and scripts
  </p>

  <div class="bg-base-300 p-3 rounded-lg flex gap-2">
    <p class="text-sm font-medium mb-1">Base URL for this instance:</p>
    <a href={baseUrl} class="text-primary font-mono text-sm"><code>{baseUrl}</code></a>
  </div>

  <div class="hidden">
    <h3 class="font-semibold mb-2">Get Started</h3>
    <ol class="list-decimal list-inside space-y-1 text-sm">
      <li>
        Generate a <a href="/app/settings/api-keys" class:text-primary={standalone}>new API key</a> with
        your desired scopes (store it securely, keep it secret!)
      </li>
      <li>
        <span>Import the</span>
        <a
          href={openApiUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary inline-flex items-center gap-1 hover:underline"
        >
          OpenAPI schema
          <ExternalLink class="w-3 h-3" />
        </a>
        <span>into a client of your choice, or use our</span>
        <a
          href={scalarUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary inline-flex items-center gap-1 hover:underline"
        >
          live explorer
          <ExternalLink class="w-3 h-3" />
        </a>
      </li>
    </ol>
  </div>
</div>
