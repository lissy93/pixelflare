<script lang="ts">
  import { onMount } from 'svelte';
  import { Wifi, Globe, Shield, Zap, Hash, ExternalLink, Network, Building2 } from '@lucide/svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { fadeIn } from '$lib/actions/fadeIn';
  import type { DetailedStatusResponse } from '@pixflare/shared/types';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: DetailedStatusResponse | null;
    loading: boolean;
  }

  const { status, loading }: Props = $props();

  let latency = $state<number | null>(null);
  let testingLatency = $state(false);

  async function testLatency() {
    if (testingLatency) return;

    testingLatency = true;
    const measurements: number[] = [];

    try {
      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        await fetch('/api/v1/status', { method: 'HEAD' });
        const end = performance.now();
        measurements.push(end - start);
      }

      const avg = measurements.reduce((a, b) => a + b, 0) / measurements.length;
      latency = Math.round(avg);
    } catch (error) {
      handleWarn(error, { operation: 'latency test', component: 'UserConnectionCard' });
      latency = null;
    } finally {
      testingLatency = false;
    }
  }

  onMount(() => {
    setTimeout(() => {
      testLatency();
    }, 2000);
  });

  function getLatencyColor(ms: number): string {
    if (ms < 100) return 'text-success';
    if (ms < 300) return 'text-warning';
    return 'text-error';
  }

  function formatProtocol(protocol: string | undefined): string {
    if (!protocol) return 'Unknown';
    return protocol.toUpperCase();
  }

  function getTlsIcon(tlsVersion: string | undefined) {
    if (!tlsVersion) return Shield;
    return Shield;
  }
</script>

<div use:fadeIn={{ delay: 100 }}>
  <SettingsCard
    title={t(m.status_yourConnection)}
    description="Connection details and network information"
  >
    {#if loading}
      <div class="flex items-center justify-center py-8">
        <span class="loading loading-spinner loading-lg"></span>
      </div>
    {:else if status}
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 mt-4">
        <!-- Location -->
        <div class="flex items-start gap-3">
          <div class="p-2 rounded-lg bg-cyan-400/10 shrink-0">
            <Globe class="w-5 h-5 text-cyan-400" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-medium">Location</div>
            <div class="text-sm opacity-70 truncate">
              {status.request.colo}
              {#if status.request.country}
                · {status.request.country}
              {/if}
            </div>
          </div>
        </div>

        <!-- Network/ISP -->
        {#if status.request.asOrganization}
          <div class="flex items-start gap-3">
            <div class="p-2 rounded-lg bg-indigo-400/10 shrink-0">
              <Building2 class="w-5 h-5 text-indigo-400" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium">Network</div>
              <div class="text-sm opacity-70 truncate" title={status.request.asOrganization}>
                {status.request.asOrganization}
                {#if status.request.asn}
                  <span class="opacity-50">· AS{status.request.asn}</span>
                {/if}
              </div>
            </div>
          </div>
        {/if}

        <!-- HTTP Protocol -->
        {#if status.request.httpProtocol}
          <div class="flex items-start gap-3">
            <div class="p-2 rounded-lg bg-fuchsia-400/10 shrink-0">
              <Network class="w-5 h-5 text-fuchsia-400" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium">Protocol</div>
              <div class="text-sm opacity-70">{formatProtocol(status.request.httpProtocol)}</div>
            </div>
          </div>
        {/if}

        <!-- TLS Version -->
        {#if status.request.tlsVersion}
          {@const TlsIcon = getTlsIcon(status.request.tlsVersion)}
          <div class="flex items-start gap-3">
            <div class="p-2 rounded-lg bg-lime-400/10 shrink-0">
              <TlsIcon class="w-5 h-5 text-lime-400" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium">Security</div>
              <div class="text-sm opacity-70">{status.request.tlsVersion}</div>
            </div>
          </div>
        {/if}

        <!-- Latency -->
        <div class="flex items-start gap-3">
          <div class="p-2 rounded-lg bg-yellow-400/10 shrink-0">
            <Zap class="w-5 h-5 text-yellow-400" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-medium">Latency</div>
            <div class="text-sm opacity-70">
              {#if testingLatency}
                <span class="loading loading-spinner loading-xs"></span>
                Testing...
              {:else if latency !== null}
                <span class={getLatencyColor(latency)}>{latency}ms</span>
              {:else}
                Unknown
              {/if}
            </div>
          </div>
        </div>

        <!-- Request ID -->
        <div class="flex items-start gap-3">
          <div class="p-2 rounded-lg bg-red-400/10 shrink-0">
            <Hash class="w-5 h-5 opacity-70 text-red-400" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-medium">{t(m.status_requestId)}</div>
            <div class="text-xs opacity-70 font-mono truncate" title={status.request.request_id}>
              {status.request.request_id}
            </div>
          </div>
        </div>
      </div>

      <!-- Speed Test Button -->
      <div class="mt-6 flex justify-center">
        <a
          href="https://speed.cloudflare.com/"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-primary btn-sm gap-2"
        >
          <Wifi class="w-4 h-4" />
          Run Speed Test
          <ExternalLink class="w-3 h-3" />
        </a>
      </div>
    {/if}
  </SettingsCard>
</div>
