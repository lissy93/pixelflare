<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
</script>

<svelte:head>
  <title>About - PixelFlare CDN</title>
  <meta name="description" content="Learn about PixelFlare CDN, the self-hosted image CDN built on Cloudflare" />
</svelte:head>

<div class="flex flex-col min-h-screen">
  <Navbar />

  <main class="flex-1 bg-base-100">
    <div class="max-w-4xl mx-auto px-4 py-16">
      <h1 class="mb-8 text-4xl font-extrabold">
        About PixelFlare
      </h1>

      <div class="prose prose-lg max-w-none">
        <p class="lead text-lg opacity-80">
          PixelFlare is a self-hosted image CDN that runs entirely on Cloudflare's infrastructure.
          Built for developers who need a reliable, fast, and cost-effective image hosting solution.
        </p>

        <h2 class="text-2xl font-bold mt-8 mb-4">Why We Built This</h2>
        <p>
          Traditional image hosting services can be expensive, restrictive, or require complex setup.
          PixelFlare leverages Cloudflare's generous free tier to provide enterprise-grade image
          hosting that anyone can deploy in minutes.
        </p>

        <h2 class="text-2xl font-bold mt-8 mb-4">Key Features</h2>
        <ul>
          <li>
            <strong>Global Edge Delivery</strong> - Images served from Cloudflare's network of data centers worldwide
          </li>
          <li>
            <strong>Automatic Transformations</strong> - On-the-fly image resizing, cropping, and format conversion
          </li>
          <li>
            <strong>Immutable URLs</strong> - Once uploaded, image URLs never change
          </li>
          <li>
            <strong>Organized Storage</strong> - Albums and tags for easy organization
          </li>
          <li>
            <strong>API Access</strong> - Full REST API for programmatic integration
          </li>
          <li>
            <strong>Privacy First</strong> - Your images, your infrastructure, your control
          </li>
        </ul>

        <h2 class="text-2xl font-bold mt-8 mb-4">Technology Stack</h2>
        <p>
          PixelFlare is built with modern, production-ready technologies:
        </p>
        <ul>
          <li><strong>Cloudflare Workers</strong> - Serverless compute at the edge</li>
          <li><strong>R2 Storage</strong> - S3-compatible object storage</li>
          <li><strong>D1 Database</strong> - SQLite at the edge</li>
          <li><strong>SvelteKit</strong> - Modern web framework for the UI</li>
          <li><strong>TypeScript</strong> - End-to-end type safety</li>
        </ul>

        <h2 class="text-2xl font-bold mt-8 mb-4">Open Source</h2>
        <p>
          PixelFlare is fully open source under the MIT license. We believe in transparency,
          community collaboration, and giving developers the tools they need without vendor lock-in.
        </p>

        <div class="alert alert-info mt-8">
          <div>
            <h3 class="text-xl font-bold">
              Get Started Today
            </h3>
            <p>
              Deploy your own instance in under 5 minutes. Check out our
              <a href="/docs" class="link link-hover font-semibold">documentation</a>
              to get started.
            </p>
          </div>
        </div>
      </div>
    </div>
  </main>

  <Footer />
</div>
