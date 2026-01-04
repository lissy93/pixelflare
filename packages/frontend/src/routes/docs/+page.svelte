<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { VARIANT_PRESETS, VARIANT_CONFIG } from '@pixflare/config';
  import { t, m } from '$lib/utils/language';

  // Split variants into width-based and special variants
  const widthVariants = VARIANT_PRESETS.filter((v) => v.startsWith('w'));
  const specialVariants = VARIANT_PRESETS.filter((v) => !v.startsWith('w'));
</script>

<PageMeta route="docs" />

<div class="flex flex-col min-h-screen">
  <Navbar />

  <main class="flex-1 bg-base-100">
    <div class="max-w-5xl mx-auto px-4 py-16">
      <h1 class="mb-8 text-4xl font-extrabold">Documentation</h1>

      <div class="grid gap-8 lg:grid-cols-4">
        <!-- Sidebar -->
        <aside class="lg:col-span-1">
          <div class="card bg-base-200 shadow-lg">
            <div class="card-body">
              <nav class="space-y-2">
                <a href="#getting-started" class="block text-sm font-medium hover:text-primary">
                  {t(m.docs_gettingStarted)}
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
                <a href="#faq" class="block text-sm opacity-70 hover:text-primary"> FAQ </a>
              </nav>
            </div>
          </div>
        </aside>

        <!-- Content -->
        <div class="lg:col-span-3 prose prose-lg max-w-none">
          <section id="getting-started">
            <h2>{t(m.docs_gettingStarted)}</h2>
            <p>
              Pixelflare is designed to be deployed on Cloudflare's infrastructure. You'll need a
              Cloudflare account to get started.
            </p>

            <h3>{t(m.docs_quickStart)}</h3>
            <ol>
              <li>{t(m.docs_forkRepo)}</li>
              <li>{t(m.docs_configureSecrets)}</li>
              <li>{t(m.docs_runDeployment)}</li>
              <li>{t(m.docs_accessCdn)}</li>
            </ol>
          </section>

          <section id="installation" class="mt-12">
            <h2>Installation</h2>
            <p>Detailed installation instructions:</p>

            <h3>{t(m.docs_prerequisites)}</h3>
            <ul>
              <li>{t(m.docs_cloudflareAccount)}</li>
              <li>{t(m.docs_githubAccount)}</li>
              <li>{t(m.docs_nodeAndPnpm)}</li>
            </ul>

            <h3>{t(m.docs_configuration)}</h3>
            <p>Set the following secrets in your GitHub repository:</p>
            <pre class="bg-base-200 p-4 rounded-lg overflow-x-auto"><code
                >CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
CLOUDFLARE_ACCOUNT_ID=your_account_id
API_HASH_SECRET=random_secret_key</code
              ></pre>
          </section>

          <section id="api" class="mt-12">
            <h2>{t(m.docs_apiReference)}</h2>
            <p>{t(m.docs_apiDescription)}</p>

            <div class="space-y-2 mt-4 not-prose">
              <div class="collapse collapse-plus bg-base-200">
                <input type="radio" name="api-accordion" />
                <div class="collapse-title text-lg font-medium">{t(m.docs_createImage)}</div>
                <div class="collapse-content">
                  <p class="mb-2">{t(m.docs_createImageDesc)}</p>
                  <pre class="bg-base-300 p-3 rounded text-sm overflow-x-auto"><code
                      >{`{
  "filename": "beach.jpg",
  "album": "summer-2025",
  "tags": ["vacation", "beach"]
}`}</code
                    ></pre>
                </div>
              </div>

              <div class="collapse collapse-plus bg-base-200">
                <input type="radio" name="api-accordion" />
                <div class="collapse-title text-lg font-medium">{t(m.docs_listImages)}</div>
                <div class="collapse-content">
                  <p>{t(m.docs_listImagesDesc)}</p>
                  <p class="mt-2 text-sm">Query parameters: limit, cursor, album, tag</p>
                </div>
              </div>

              <div class="collapse collapse-plus bg-base-200">
                <input type="radio" name="api-accordion" />
                <div class="collapse-title text-lg font-medium">GET /v1/images/:id - Get Image</div>
                <div class="collapse-content">
                  <p>{t(m.docs_getImageDesc)}</p>
                </div>
              </div>
            </div>
          </section>

          <section id="variants" class="mt-12">
            <h2>{t(m.docs_imageVariants)}</h2>
            <p>Pixelflare automatically generates image variants for optimal delivery:</p>

            <div class="mt-4 grid gap-4 sm:grid-cols-2 not-prose">
              <div class="card bg-base-200 shadow-md">
                <div class="card-body">
                  <h4 class="card-title">{t(m.docs_widthVariants)}</h4>
                  <ul class="text-sm space-y-1 opacity-80">
                    {#each widthVariants as variant}
                      <li>{variant} - {VARIANT_CONFIG[variant].description}</li>
                    {/each}
                  </ul>
                </div>
              </div>

              <div class="card bg-base-200 shadow-md">
                <div class="card-body">
                  <h4 class="card-title">{t(m.docs_specialVariants)}</h4>
                  <ul class="text-sm space-y-1 opacity-80">
                    {#each specialVariants as variant}
                      <li>{variant} - {VARIANT_CONFIG[variant].description}</li>
                    {/each}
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
                <div class="collapse-title text-lg font-medium">{t(m.docs_faqReallyFree)}</div>
                <div class="collapse-content">
                  <p>
                    Yes! Pixelflare runs on Cloudflare's generous free tier. You only pay if you
                    exceed the free limits, which are quite high for most use cases.
                  </p>
                </div>
              </div>

              <div class="collapse collapse-arrow bg-base-200">
                <input type="radio" name="faq-accordion" />
                <div class="collapse-title text-lg font-medium">{t(m.docs_faqCustomDomain)}</div>
                <div class="collapse-content">
                  <p>
                    Absolutely! Configure your domain in Cloudflare and update the environment
                    variables.
                  </p>
                </div>
              </div>

              <div class="collapse collapse-arrow bg-base-200">
                <input type="radio" name="faq-accordion" />
                <div class="collapse-title text-lg font-medium">
                  {t(m.docs_faqFormatsSupported)}
                </div>
                <div class="collapse-content">
                  <p>{t(m.docs_supportedFormats)}</p>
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
