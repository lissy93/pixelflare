<script lang="ts">
  import { slide } from 'svelte/transition';
  import { ChevronDown, ChevronRight, Globe } from '@lucide/svelte';
  import { formatNumber } from '$lib/utils/format';
  import type { GroupedReferrerDomain } from '$lib/utils/referrer-helpers';

  const { domains }: { domains: GroupedReferrerDomain[] } = $props();

  const maxCount = $derived(domains.length > 0 ? domains[0].total_count : 1);
  let expandedDomains = $state<Set<string>>(new Set());

  function toggleDomain(domain: string) {
    const newSet = new Set(expandedDomains);
    if (newSet.has(domain)) {
      newSet.delete(domain);
    } else {
      newSet.add(domain);
    }
    expandedDomains = newSet;
  }
</script>

<div class="space-y-2">
  {#each domains as domain}
    {@const percentage = (domain.total_count / maxCount) * 100}
    {@const isExpanded = expandedDomains.has(domain.domain)}
    {@const hasMultipleUrls = domain.urls.length > 1}

    <div class="space-y-1">
      <div class="flex items-center gap-2">
        <!-- Expand Button -->
        <div class="w-5 shrink-0">
          {#if hasMultipleUrls}
            <button
              onclick={() => toggleDomain(domain.domain)}
              class="btn btn-ghost btn-xs p-0 min-h-0 h-5 w-5"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {#if isExpanded}
                <ChevronDown class="w-3 h-3" />
              {:else}
                <ChevronRight class="w-3 h-3" />
              {/if}
            </button>
          {/if}
        </div>

        <!-- Domain Info -->
        <div class="w-28 truncate flex items-center gap-1" title={domain.display_name}>
          {#if domain.is_direct}
            <Globe class="h-4 w-4 shrink-0 text-base-content/50" />
          {:else if domain.favicon_url}
            <img
              src={domain.favicon_url}
              alt=""
              class="outline-none border-none h-4 w-4 shrink-0 rounded-xs"
              onerror={(e) => {
                const img = e.currentTarget as HTMLImageElement;
                img.style.display = 'none';
                img.nextElementSibling?.classList.remove('hidden');
              }}
            />
            <Globe class="hidden h-4 w-4 shrink-0 text-base-content/50" />
          {:else}
            <Globe class="h-4 w-4 shrink-0 text-base-content/50" />
          {/if}
          <span class="text-sm truncate">{domain.display_name}</span>
          {#if hasMultipleUrls}
            <span class="badge badge-xs badge-ghost shrink-0">{domain.urls.length}</span>
          {/if}
        </div>

        <!-- Progress Bar -->
        <div class="flex-1 bg-base-300 rounded-full h-2 overflow-hidden">
          <div
            class="bg-accent/80 h-full rounded-full transition-all duration-300 hover:bg-accent"
            style="width: {percentage}%"
          ></div>
        </div>

        <!-- Count -->
        <div class="text-md text-base-content/70 w-12 text-right">
          {formatNumber(domain.total_count)}
        </div>
      </div>

      <!-- Expanded URLs -->
      {#if isExpanded && hasMultipleUrls}
        <div
          class="ml-5 pl-4 border-l-2 border-base-content/10 space-y-1"
          transition:slide|local={{ duration: 200 }}
        >
          {#each domain.urls as url}
            <div class="flex items-center gap-2">
              <div class="w-28 truncate text-xs text-base-content/60" title={url.url}>
                <span class="opacity-50">↳</span>
                {url.path}
              </div>
              <div class="flex-1 bg-base-200 rounded-full h-1.5 overflow-hidden">
                <div
                  class="bg-accent/60 h-full rounded-full"
                  style="width: {url.percentage}%"
                ></div>
              </div>
              <div class="text-xs text-base-content/60 w-12 text-right">
                {formatNumber(url.count)}
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>
