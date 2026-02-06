<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import SectionNav from '$lib/components/layout/SectionNav.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import HeroSection from '$lib/components/home/HeroSection.svelte';
  import CloudflareSection from '$lib/components/home/CloudflareSection.svelte';
  import CoreFeaturesSection from '$lib/components/home/CoreFeaturesSection.svelte';
  import DataOwnershipSection from '$lib/components/home/DataOwnershipSection.svelte';
  import WebUISection from '$lib/components/home/WebUISection.svelte';
  import StatsSection from '$lib/components/home/StatsSection.svelte';
  import APISection from '$lib/components/home/APISection.svelte';
  import DeploymentSection from '$lib/components/home/DeploymentSection.svelte';
  import PricingSection from '$lib/components/home/PricingSection.svelte';
  import CTASection from '$lib/components/home/CTASection.svelte';
</script>

<PageMeta route="home" />

<div class="flex flex-col min-h-screen">
  <Navbar transparent hideOnTop />
  <SectionNav />

  <main>
    <p>TEST</p>
    <HeroSection />
    <CoreFeaturesSection />
    <WebUISection />
    <StatsSection />
    <DataOwnershipSection />
    <APISection />
    <DeploymentSection />
    <CloudflareSection />
    <PricingSection />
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

  /* Use content-visibility to defer rendering of off-screen sections */
  main > :global(section:not(:first-child)) {
    content-visibility: auto;
    /* Sections are min-height: 100vh minus navbar (4rem), so roughly 95vh */
    contain-intrinsic-size: auto 95vh;
  }

  /* Hero section is always visible, so don't defer rendering */
  main > :global(section:first-child) {
    content-visibility: visible;
  }

  /* Only enable scroll snap on larger viewports where sections are more distinct */
  @media (min-height: 800px) {
    :global(html) {
      /* scroll-snap-type: y proximity; */
      scroll-padding-top: 4rem; /* Account for navbar height */
    }

    /* Each section snaps gently to start when scrolling */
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
