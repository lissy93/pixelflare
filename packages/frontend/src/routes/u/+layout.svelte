<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
</script>

<Navbar />
<main class="max-w-7xl mt-18 mx-auto px-4 sm:px-6 lg:px-8">
  <slot />
</main>
