<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import FeaturesTimeline from '$lib/components/home/FeaturesTimeline.svelte';
</script>

<PageMeta route="about/features" />

<div class="flex flex-col min-h-screen">
  <Navbar />
  <FeaturesTimeline />
  <Footer />
</div>
