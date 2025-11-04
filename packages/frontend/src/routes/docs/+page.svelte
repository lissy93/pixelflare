<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
</script>

<svelte:head>
  <title>Documentation - PixelFlare CDN</title>
  <meta name="description" content="Learn how to deploy and use PixelFlare CDN" />
</svelte:head>

<div class="flex flex-col min-h-screen">
  <Navbar />

  <main class="flex-1 bg-base-100">
    <div class="max-w-5xl mx-auto px-4 py-16">
      <h1 class="mb-8 text-4xl font-extrabold">
        Documentation
      </h1>

      <div class="grid gap-8 lg:grid-cols-4">
        <!-- Sidebar -->
        <aside class="lg:col-span-1">
          <div class="card bg-base-200 shadow-lg">
            <div class="card-body">
              <nav class="space-y-2">
                <a href="#getting-started" class="block text-sm font-medium hover:text-primary">
                  Getting Started
                </a>
                <a href="#installation" class="block text-sm opacity-70 hover:text-primary">
                  Installation
                </a>
                <a href="#api" class="block text-sm opacity-70 hover:text-primary">
                  API Reference
                </a>
                <a href="#variants" class="block text-sm opacity-70 hover:text-primary">
                  Image Variants
                </a>
                <a href="#faq" class="block text-sm opacity-70 hover:text-primary">
                  FAQ
                </a>
              </nav>
            </div>
          </div>
        </aside>

        <!-- Content -->
        <div class="lg:col-span-3 prose prose-lg max-w-none">
          <section id="getting-started">
            <h2>Getting Started</h2>
            <p>
              PixelFlare is designed to be deployed on Cloudflare's infrastructure.
              You'll need a Cloudflare account to get started.
            </p>

            <h3>Quick Start</h3>
            <ol>
              <li>Fork the repository</li>
              <li>Configure GitHub secrets</li>
              <li>Run the deployment workflow</li>
              <li>Access your CDN!</li>
            </ol>
          </section>

          <section id="installation" class="mt-12">
            <h2>Installation</h2>
            <p>
              Detailed installation instructions:
            </p>

            <h3>1. Prerequisites</h3>
            <ul>
              <li>Cloudflare account</li>
              <li>GitHub account</li>
              <li>Node.js 20+ and pnpm</li>
            </ul>

            <h3>2. Configuration</h3>
            <p>
              Set the following secrets in your GitHub repository:
            </p>
            <pre class="bg-base-200 p-4 rounded-lg overflow-x-auto"><code>CF_API_TOKEN=your_cloudflare_api_token
CF_ACCOUNT_ID=your_account_id
API_HASH_SECRET=random_secret_key</code></pre>
          </section>

          <section id="api" class="mt-12">
            <h2>API Reference</h2>
            <p>
              PixelFlare provides a RESTful API for programmatic access.
            </p>

            <div class="space-y-2 mt-4 not-prose">
              <div class="collapse collapse-plus bg-base-200">
                <input type="radio" name="api-accordion" />
                <div class="collapse-title text-lg font-medium">
                  POST /v1/images - Create Image
                </div>
                <div class="collapse-content">
                  <p class="mb-2">Create a new image and get an upload URL.</p>
                  <pre class="bg-base-300 p-3 rounded text-sm overflow-x-auto"><code>{`{
  "filename": "beach.jpg",
  "album": "summer-2025",
  "tags": ["vacation", "beach"]
}`}</code></pre>
                </div>
              </div>

              <div class="collapse collapse-plus bg-base-200">
                <input type="radio" name="api-accordion" />
                <div class="collapse-title text-lg font-medium">
                  GET /v1/images - List Images
                </div>
                <div class="collapse-content">
                  <p>List all images with optional filtering.</p>
                  <p class="mt-2 text-sm">Query parameters: limit, cursor, album, tag</p>
                </div>
              </div>

              <div class="collapse collapse-plus bg-base-200">
                <input type="radio" name="api-accordion" />
                <div class="collapse-title text-lg font-medium">
                  GET /v1/images/:id - Get Image
                </div>
                <div class="collapse-content">
                  <p>Retrieve metadata for a specific image.</p>
                </div>
              </div>
            </div>
          </section>

          <section id="variants" class="mt-12">
            <h2>Image Variants</h2>
            <p>
              PixelFlare automatically generates image variants for optimal delivery:
            </p>

            <div class="mt-4 grid gap-4 sm:grid-cols-2 not-prose">
              <div class="card bg-base-200 shadow-md">
                <div class="card-body">
                  <h4 class="card-title">Width Variants</h4>
                  <ul class="text-sm space-y-1 opacity-80">
                    <li>w128 - Max width 128px</li>
                    <li>w256 - Max width 256px</li>
                    <li>w512 - Max width 512px</li>
                    <li>w1024 - Max width 1024px</li>
                    <li>w1536 - Max width 1536px</li>
                    <li>w2048 - Max width 2048px</li>
                  </ul>
                </div>
              </div>

              <div class="card bg-base-200 shadow-md">
                <div class="card-body">
                  <h4 class="card-title">Special Variants</h4>
                  <ul class="text-sm space-y-1 opacity-80">
                    <li>thumb - 128×128 square</li>
                    <li>og-image - 1200×630 social card</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section id="faq" class="mt-12">
            <h2>FAQ</h2>

            <div class="space-y-2 mt-4 not-prose">
              <div class="collapse collapse-arrow bg-base-200">
                <input type="radio" name="faq-accordion" />
                <div class="collapse-title text-lg font-medium">
                  Is PixelFlare really free?
                </div>
                <div class="collapse-content">
                  <p>
                    Yes! PixelFlare runs on Cloudflare's generous free tier. You only pay if you exceed
                    the free limits, which are quite high for most use cases.
                  </p>
                </div>
              </div>

              <div class="collapse collapse-arrow bg-base-200">
                <input type="radio" name="faq-accordion" />
                <div class="collapse-title text-lg font-medium">
                  Can I use my own domain?
                </div>
                <div class="collapse-content">
                  <p>
                    Absolutely! Configure your domain in Cloudflare and update the environment variables.
                  </p>
                </div>
              </div>

              <div class="collapse collapse-arrow bg-base-200">
                <input type="radio" name="faq-accordion" />
                <div class="collapse-title text-lg font-medium">
                  What image formats are supported?
                </div>
                <div class="collapse-content">
                  <p>
                    JPEG, PNG, WebP, AVIF, GIF, SVG, and HEIC are all supported.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </main>

  <Footer />
</div>
