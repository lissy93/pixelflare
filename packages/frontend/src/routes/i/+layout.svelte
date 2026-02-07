<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
</script>

<Navbar relative />
<main class="max-w-7xl mx-auto p-4 sm:px-6 lg:px-8">
  <slot />
</main>
