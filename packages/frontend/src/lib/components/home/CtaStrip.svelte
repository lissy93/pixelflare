<script lang="ts">
  /**
   * The sheet that closes a step: a line of copy and one button out
   */
  import type { Component } from 'svelte';

  interface Props {
    title: string;
    description: string;
    href: string;
    label: string;
    icon: Component;
  }

  const { title, description, href, label, icon: Icon }: Props = $props();
</script>

<div class="pf-sheet strip">
  <div>
    <h3 class="strip-title">{title}</h3>
    <p class="pf-muted">{description}</p>
  </div>
  <a {href} target="_blank" rel="noopener noreferrer" class="pf-btn pf-btn--primary">
    <Icon size={18} />
    {label}
  </a>
</div>

<style>
  /* Always closes a step, below whatever the step showed */
  .strip {
    margin-top: 1.5rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.25rem 1.5rem;
  }

  .strip-title {
    font-size: 1.15rem;
    font-weight: 800;
    letter-spacing: -0.01em;
    margin: 0 0 0.2rem;
  }

  .strip p {
    margin: 0;
    font-size: 0.9rem;
  }
</style>
