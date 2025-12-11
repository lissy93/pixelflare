<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import HeroSection from '$lib/components/home/HeroSection.svelte';
  import FeaturesTimeline from '$lib/components/home/FeaturesTimeline.svelte';
  import CloudflareSection from '$lib/components/home/CloudflareSection.svelte';
  import APISection from '$lib/components/home/APISection.svelte';
  import DeploymentSection from '$lib/components/home/DeploymentSection.svelte';
  import CTASection from '$lib/components/home/CTASection.svelte';
</script>

<PageMeta route="home" />

<div class="flex flex-col min-h-screen">
  <Navbar transparent hideOnTop />

  <main>
    <HeroSection />
    <CloudflareSection />
    <!-- <FeaturesTimeline /> -->
    <APISection />
    <DeploymentSection />
    <CTASection />
  </main>

  <Footer />
</div>

<style>
  /* Enable smooth scrolling globally */
  :global(html) {
    scroll-behavior: smooth;
  }

  /* Disable smooth scrolling for users who prefer reduced motion */
  @media (prefers-reduced-motion: reduce) {
    :global(html) {
      scroll-behavior: auto;
    }
  }

  /* Optimize paint performance */
  main {
    contain: layout style;
  }

  /* Only enable scroll snap on larger viewports where sections are more distinct */
  @media (min-height: 800px) {
    :global(html) {
      scroll-snap-type: y proximity;
    }

    /* Each section snaps to start when scrolling, but only short sections */
    main > :global(section:not(.no-snap)) {
      scroll-snap-align: start;
      scroll-snap-stop: normal;
    }

    /* Disable scroll snap for users who prefer reduced motion */
    @media (prefers-reduced-motion: reduce) {
      :global(html) {
        scroll-snap-type: none;
      }
    }
  }
</style>
