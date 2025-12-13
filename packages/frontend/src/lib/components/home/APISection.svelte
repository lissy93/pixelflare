<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Code, Upload, FolderOpen, Search, Settings, BarChart3, FileCode } from 'lucide-svelte';

  const features = [
    {
      icon: Upload,
      title: 'Upload images',
      description: 'Upload assets to your library from anywhere',
      request: `curl -X POST https://pixelflare.cc/api/v1/images \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -F "file=@photo.jpg" \\
  -F "album=vacation" \\
  -F "privacy=public"`,
      response: `{
  "success": true,
  "data": {
    "id": "abc123",
    "url": "https://cdn.example.com/i/abc123"
  }
}`,
    },
    {
      icon: FolderOpen,
      title: 'Manage your library',
      description: 'Organise images with tags, albums, favourites and more',
      request: `curl -X PATCH https://pixelflare.cc/api/v1/images/abc123 \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "album": "family-photos",
    "tags": ["summer", "beach"],
    "favorite": true
  }'`,
      response: null,
    },
    {
      icon: Search,
      title: 'Easily find images',
      description: 'With auto classification and AI-powered deep search',
      request: `curl https://pixelflare.cc/api/v1/images/search \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -G -d "q=beach sunset" \\
     -d "tags=vacation" \\
     -d "limit=20"`,
      response: `{
  "results": [
    {"id": "abc123", "score": 0.95},
    {"id": "def456", "score": 0.87}
  ]
}`,
    },
    {
      icon: Settings,
      title: 'Configure your settings',
      description: 'Setup custom domains, schedule automated backups and manage usage',
      request: `curl -X PUT https://pixelflare.cc/api/v1/settings \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "customDomain": "cdn.example.com",
    "backupSchedule": "daily",
    "maxStorage": "100GB"
  }'`,
      response: null,
    },
    {
      icon: BarChart3,
      title: 'Get insightful data',
      description: 'View per-image usage, regional request data, bandwidth and more',
      request: `curl https://pixelflare.cc/api/v1/analytics \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -G -d "period=7d" \\
     -d "metric=bandwidth"`,
      response: `{
  "totalViews": 15420,
  "bandwidth": "2.4 GB",
  "topRegions": ["US", "GB", "DE"]
}`,
    },
  ];

  let selectedIndex = 0;
  let hoveredIndex = 0;

  $: currentFeature = features[selectedIndex];
</script>

<section
  id="api"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-200/60"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Top header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 rounded-full mb-3">
          <Code size={14} class="text-sky-500" />
          <span class="text-xs font-medium text-sky-500 uppercase tracking-wider"
            >Developer API</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Full <span class="text-sky-500">REST API</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          Integrate Pixelflare into your workflows with our comprehensive API
        </p>
      </div>

      <!-- Two Cards Side by Side -->
      <div
        class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.api-card', duration: 600 }}
      >
        <!-- Left Card: Features -->
        <div class="api-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">API Features</h3>
            <div class="flex flex-col gap-1 relative">
              <!-- Floating hover background -->
              <div
                class="absolute inset-x-0 bg-base-200 border border-sky-500/20 rounded-lg transition-all duration-300 ease-out pointer-events-none"
                style="height: 68px; transform: translateY({hoveredIndex * 72}px)"
              ></div>

              {#each features as feature, i}
                {@const Icon = feature.icon}
                <button
                  class="flex items-start gap-3 p-3.5 rounded-lg cursor-pointer transition-all duration-200 border border-transparent relative z-10 h-[68px] {selectedIndex ===
                  i
                    ? 'bg-sky-500/10 border-sky-500/30'
                    : ''}"
                  on:click={() => (selectedIndex = i)}
                  on:mouseenter={() => (hoveredIndex = i)}
                >
                  <div
                    class="flex items-center justify-center p-2 rounded-lg transition-all duration-200 {selectedIndex ===
                    i
                      ? 'bg-sky-500/20 text-sky-500'
                      : 'bg-base-200 text-base-content/60'}"
                  >
                    <Icon size={18} />
                  </div>
                  <div class="flex-1 text-left">
                    <div class="font-semibold text-sm mb-0.5">{feature.title}</div>
                    <p class="text-xs text-base-content/60">{feature.description}</p>
                  </div>
                </button>
              {/each}
            </div>
          </div>
        </div>

        <!-- Right Card: Code Example -->
        <div class="api-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">Example Request</h3>
            <div class="flex flex-col gap-3">
              {#key selectedIndex}
                <div class="animate-slide-in">
                  <div class="text-xs font-semibold text-base-content/60 mb-1.5">Request</div>
                  <div class="bg-base-200 border border-base-300/50 rounded-lg p-3 overflow-x-auto">
                    <pre class="text-xs leading-relaxed text-base-content/80 font-mono"><code
                        >{currentFeature.request}</code
                      ></pre>
                  </div>
                </div>

                {#if currentFeature.response}
                  <div class="animate-slide-in" style="animation-delay: 50ms">
                    <div class="text-xs font-semibold text-base-content/60 mb-1.5">Response</div>
                    <div
                      class="bg-base-200 border border-base-300/50 rounded-lg p-3 overflow-x-auto"
                    >
                      <pre class="text-xs leading-relaxed text-base-content/80 font-mono"><code
                          >{currentFeature.response}</code
                        ></pre>
                    </div>
                  </div>
                {/if}
              {/key}
            </div>
          </div>
        </div>
      </div>

      <!-- CTA Card -->
      <div
        class="card bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-sky-500/10 backdrop-blur border border-sky-500/20 shadow-lg"
        use:scrollReveal={{ duration: 600, delay: 200 }}
      >
        <div class="card-body p-6 flex flex-row items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 class="font-bold text-lg mb-1">Ready to integrate?</h3>
            <p class="text-sm text-base-content/60">Generate your API key and start building</p>
          </div>
          <a
            href="https://pixelflare.cc/api/v1/docs"
            target="_blank"
            rel="noopener noreferrer"
            class="btn gap-2 bg-sky-500 hover:bg-sky-600 text-white border-0"
          >
            <FileCode size={18} />
            View API Docs
          </a>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .animate-slide-in {
    animation: slideIn 0.4s ease;
  }

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .card {
    position: relative;
    overflow: hidden;
    border-radius: 1rem;
    corner-shape: round;
    box-shadow:
      0 8px 20px -6px rgb(0 0 0 / 0.12),
      0 2px 6px -2px rgb(0 0 0 / 0.08),
      inset 0 1px 2px 0 rgb(255 255 255 / 0.04),
      inset 0 -1px 3px 0 rgb(0 0 0 / 0.02);
  }

  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgb(255 255 255 / 0.1) 0%,
      rgb(255 255 255 / 0.03) 40%,
      transparent 60%
    );
    opacity: 0.3;
    border-radius: inherit;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .animate-slide-in {
      animation: none;
    }
    button:hover {
      transform: none !important;
    }
  }
</style>
