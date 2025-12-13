<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import {
    Upload,
    FolderTree,
    Search,
    Image,
    BarChart2,
    ShieldCheck,
    Monitor,
  } from 'lucide-svelte';

  const features = [
    {
      icon: Upload,
      title: 'Seamless uploads',
      description:
        'Drag & drop, paste, or import URLs. Bulk upload and resumable transfers supported',
      screenshot: 'upload-placeholder.png',
    },
    {
      icon: FolderTree,
      title: 'Powerful organization',
      description: 'Keep your library tidy with albums, tags, favourites, and smart collections',
      screenshot: 'organize-placeholder.png',
    },
    {
      icon: Search,
      title: 'AI-powered search',
      description: 'Find anything instantly with deep search across images, tags, and metadata',
      screenshot: 'search-placeholder.png',
    },
    {
      icon: Image,
      title: 'Beautiful image viewer',
      description: 'Full-screen viewer with detailed EXIF data, transformations, and sharing',
      screenshot: 'viewer-placeholder.png',
    },
    {
      icon: BarChart2,
      title: 'Real-time analytics',
      description: 'Track bandwidth, requests, storage, and transformation usage live',
      screenshot: 'analytics-placeholder.png',
    },
    {
      icon: ShieldCheck,
      title: 'Secure sharing',
      description: 'Private assets, signed URLs, expiring links, and granular permissions',
      screenshot: 'sharing-placeholder.png',
    },
  ];

  let selectedIndex = 0;
  let hoveredIndex = 0;
  let autoPlayInterval: ReturnType<typeof setInterval>;

  $: currentFeature = features[selectedIndex];

  // Auto-play functionality
  function startAutoPlay() {
    autoPlayInterval = setInterval(() => {
      selectedIndex = (selectedIndex + 1) % features.length;
      hoveredIndex = selectedIndex;
    }, 6000);
  }

  function resetAutoPlay() {
    clearInterval(autoPlayInterval);
    startAutoPlay();
  }

  // Start auto-play on mount
  import { onMount, onDestroy } from 'svelte';
  onMount(() => {
    startAutoPlay();
  });

  onDestroy(() => {
    clearInterval(autoPlayInterval);
  });
</script>

<section
  id="web-ui"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Top header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 rounded-full mb-3">
          <Monitor size={14} class="text-indigo-500" />
          <span class="text-xs font-medium text-indigo-500 uppercase tracking-wider">Web UI</span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Intuitive <span class="text-indigo-500">dashboard</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          Powerful features wrapped in the best UI you've ever used
        </p>
      </div>

      <!-- Two Cards Side by Side -->
      <div
        class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.ui-card', duration: 600 }}
      >
        <!-- Left Card: Features -->
        <div class="ui-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">Key Features</h3>
            <div class="flex flex-col gap-1 relative">
              <!-- Floating hover background -->
              <div
                class="absolute inset-x-0 bg-base-200 border border-indigo-500/20 rounded-lg transition-all duration-300 ease-out pointer-events-none"
                style="height: 68px; transform: translateY({hoveredIndex * 72}px)"
              ></div>

              {#each features as feature, i}
                {@const Icon = feature.icon}
                <button
                  class="flex items-start gap-3 p-3.5 rounded-lg cursor-pointer transition-all duration-200 border border-transparent relative z-10 h-[68px] {selectedIndex ===
                  i
                    ? 'bg-indigo-500/10 border-indigo-500/30'
                    : ''}"
                  on:click={() => {
                    selectedIndex = i;
                    resetAutoPlay();
                  }}
                  on:mouseenter={() => (hoveredIndex = i)}
                >
                  <div
                    class="flex items-center justify-center p-2 rounded-lg transition-all duration-200 {selectedIndex ===
                    i
                      ? 'bg-indigo-500/20 text-indigo-500'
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

        <!-- Right Card: Screenshot Preview -->
        <div class="ui-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">Preview</h3>
            <div
              class="screenshot-container rounded-lg overflow-hidden bg-base-200 border border-base-300/50 relative"
            >
              {#key selectedIndex}
                {@const Icon = currentFeature.icon}
                <div
                  class="animate-slide-up aspect-video flex items-center justify-center absolute inset-0"
                >
                  <!-- Placeholder for screenshot -->
                  <div class="text-center p-8">
                    <div
                      class="w-16 h-16 mx-auto mb-3 rounded-xl bg-indigo-500/10 flex items-center justify-center"
                    >
                      <Icon size={32} class="text-indigo-500" />
                    </div>
                    <p class="text-sm font-medium text-base-content/70">
                      {currentFeature.title}
                    </p>
                    <p class="text-xs text-base-content/50 mt-1">Screenshot placeholder</p>
                  </div>
                </div>
              {/key}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .animate-slide-up {
    animation: slideUp 0.5s ease;
  }

  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .screenshot-container {
    min-height: 300px;
    position: relative;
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
    .animate-slide-up {
      animation: none;
    }
    button:hover {
      transform: none !important;
    }
  }
</style>
