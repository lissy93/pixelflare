<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import HeroSection from '$lib/components/home/HeroSection.svelte';
  import FeaturesTimeline from '$lib/components/home/FeaturesTimeline.svelte';
  import CloudflareSection from '$lib/components/home/CloudflareSection.svelte';
  import DeploymentSection from '$lib/components/home/DeploymentSection.svelte';
  import CTASection from '$lib/components/home/CTASection.svelte';
</script>

<PageMeta route="home" />

<div class="flex flex-col min-h-screen">
  <Navbar transparent hideOnTop />

  <main>
    <HeroSection />
    <CloudflareSection />
    <FeaturesTimeline />
    <DeploymentSection />
    <CTASection />
  </main>

  <Footer />
</div>

<style>
  /* Enable smooth scrolling globally */
  :global(html) {
    scroll-behavior: smooth;
    scroll-snap-type: y proximity;
  }

  /* Disable smooth scrolling for users who prefer reduced motion */
  @media (prefers-reduced-motion: reduce) {
    :global(html) {
      scroll-behavior: auto;
      scroll-snap-type: none;
    }
  }

  /* Optimize paint performance */
  main {
    contain: layout style;
  }

  /* Each section snaps to start when scrolling */
  main > :global(section) {
    scroll-snap-align: start;
    scroll-snap-stop: normal;
  }
</style>
