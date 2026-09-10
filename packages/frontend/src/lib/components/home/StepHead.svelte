<script lang="ts">
  /**
   * The heading is a snippet, so each step composes its own highlight
   */
  import type { Snippet } from 'svelte';

  interface Props {
    num: string;
    tab: string;
    subtitle?: string;
    title: Snippet;
  }

  const { num, tab, subtitle, title }: Props = $props();
</script>

<header class="pf-step-head">
  <div class="pf-step-num" aria-hidden="true">{num}</div>
  <div>
    <h2 class="pf-h2">{@render title()}</h2>
    {#if subtitle}
      <p class="pf-sub">{subtitle}</p>
    {/if}
    <span class="pf-tag pf-step-tag">{tab}</span>
  </div>
</header>
