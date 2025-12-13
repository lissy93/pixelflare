<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { tooltip } from '$lib/actions/tooltip';
  import { GitFork, Key, Rocket, Github, GitBranch, Layers, Package, Zap } from 'lucide-svelte';

  const steps = [
    {
      icon: GitFork,
      title: 'Fork',
      description: 'Clone our GitHub repo',
    },
    {
      icon: Key,
      title: 'Configure',
      description: 'Add environment vars',
    },
    {
      icon: Rocket,
      title: 'Deploy',
      description: 'Run GitHub Action',
    },
  ];
</script>

<section
  id="deployment"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-200/60"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Top header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-pink-400/10 rounded-full mb-3">
          <Github size={14} class="text-pink-400" />
          <span class="text-xs font-medium text-pink-400 uppercase tracking-wider">Open Source</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Deploy in <span class="text-pink-400">minutes</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          Self-host Pixelflare with our easy automated workflow
        </p>
      </div>

      <!-- Two Cards Side by Side -->
      <div
        class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.deploy-card', duration: 600 }}
      >
        <!-- Left Card: Steps -->
        <div
          class="deploy-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg"
        >
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">3-Step Deploy</h3>
            <div class="flex flex-col gap-4">
              {#each steps as step, i}
                {@const Icon = step.icon}
                <div class="flex items-start gap-3">
                  <div
                    class="  flex
										items-center
										justify-center
										w-8
										h-8
										min-w-8
										rounded-full
										text-[oklch(var(--p))]
										text-sm
										bg-pink-400/80
										font-bold"
                  >
                    {i + 1}
                  </div>
                  <div class="flex-1">
                    <div class="flex items-center gap-2 mb-1">
                      <Icon size={16} class="text-pink-400" />
                      <span class="font-semibold text-sm">{step.title}</span>
                    </div>
                    <p class="text-xs text-base-content/60">{step.description}</p>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <!-- Right Card: Workflow Diagram -->
        <div
          class="deploy-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg"
        >
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">How it works</h3>
            <div class="workflow-diagram flex items-center justify-center gap-2 flex-wrap">
              <!-- GitHub -->
              <div
                class="workflow-node"
                use:tooltip={{ text: 'Your source code repository', delay: 300 }}
              >
                <Github size={24} />
                <span>GitHub</span>
              </div>
              <div class="workflow-arrow-h">→</div>

              <!-- Actions -->
              <div
                class="workflow-node"
                use:tooltip={{ text: 'Automated deployment workflow', delay: 300 }}
              >
                <GitBranch size={24} />
                <span>Actions</span>
              </div>
              <div class="workflow-arrow-h">→</div>

              <!-- Terraform -->
              <div
                class="workflow-node workflow-node-sm"
                use:tooltip={{ text: 'Provisions cloud infrastructure', delay: 300 }}
              >
                <Layers size={22} />
                <span>Terraform</span>
              </div>
              <span class="text-base-content/40 text-sm">+</span>

              <!-- Wrangler -->
              <div
                class="workflow-node workflow-node-sm"
                use:tooltip={{ text: 'Deploys to Cloudflare Workers', delay: 300 }}
              >
                <Package size={22} />
                <span>Wrangler</span>
              </div>
              <div class="workflow-arrow-h">→</div>

              <!-- Live -->
              <div
                class="workflow-node workflow-node-live"
                use:tooltip={{ text: 'Your instance is running!', delay: 300 }}
              >
                <Zap size={24} />
                <span class="font-semibold">Live!</span>
              </div>
            </div>
            <div>
              <p>
                Our code is hosted on GitHub, and GitHub Actions orchestrates the deployment
                workflow, using Terraform to provision infrastructure and Wrangler to package and
                publish the application.
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- CTA Card -->
      <div
        class="card bg-gradient-to-r from-pink-400/10 via-pink-400/5 to-pink-400/10 backdrop-blur border border-pink-400/20 shadow-lg"
        use:scrollReveal={{ duration: 600, delay: 200 }}
      >
        <div class="card-body p-6 flex flex-row items-center justify-between">
          <div>
            <h3 class="font-bold text-lg mb-1">Ready to deploy?</h3>
            <p class="text-sm text-base-content/60">
              Fork our repository and get started in minutes
            </p>
          </div>
          <a
            href="https://github.com/lissy93/pixelflare"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-pink-400 gap-2"
          >
            <Github size={18} />
            View on GitHub
          </a>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .workflow-node {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.375rem;
    padding: 0.75rem;
    background: oklch(var(--b2));
    border: 1px solid oklch(var(--bc) / 0.1);
    border-radius: 0.5rem;
    font-size: 0.75rem;
    font-weight: 500;
    color: oklch(var(--bc) / 0.8);
    text-align: center;
    cursor: help;
    transition: all 0.2s ease;
  }

  .workflow-node:hover {
    background: oklch(var(--b3));
    border-color: oklch(var(--p) / 0.2);
    transform: translateY(-2px);
  }

  .workflow-node-sm {
    padding: 0.625rem;
    font-size: 0.7rem;
  }

  .workflow-node-live {
    background: linear-gradient(135deg, oklch(var(--p) / 0.15), oklch(var(--a) / 0.15));
    border-color: oklch(var(--p) / 0.3);
    color: oklch(var(--p));
  }

  .workflow-node-live:hover {
    background: linear-gradient(135deg, oklch(var(--p) / 0.2), oklch(var(--a) / 0.2));
  }

  .workflow-arrow-h {
    font-size: 1.25rem;
    color: oklch(var(--p));
    font-weight: bold;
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
    .workflow-node {
      transition: none;
    }
    .workflow-node:hover {
      transform: none;
    }
  }
</style>
