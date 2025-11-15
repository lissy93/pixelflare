<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { accessibilityStore } from '$lib/stores/accessibility.svelte';
  import { Toaster } from '$lib/components/ui/Toast';

  const { children } = $props();

  onMount(() => {
    // Check auth status on mount
    authStore.check();
    // Initialize accessibility settings
    accessibilityStore.init();
  });
</script>
<svelte:head>
  <title>PixelFlare CDN - Self-hosted Image CDN</title>
  <meta name="description" content="Self-hosted image CDN on Cloudflare" />
</svelte:head>

<div class="h-full">
  {@render children()}
</div>

<!-- Global toast container -->
<Toaster />
