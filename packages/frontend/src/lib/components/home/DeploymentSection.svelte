<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { tooltip } from '$lib/actions/tooltip';
  import { GitFork, Key, Rocket, GitBranch, Layers, Package, Zap } from '@lucide/svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { t, m } from '$lib/utils/language';
  import '$lib/styles/card-base.css';

  const steps = [
    {
      icon: GitFork,
      titleKey: 'home_deployment_step1_title',
      descriptionKey: 'home_deployment_step1_description',
    },
    {
      icon: Key,
      titleKey: 'home_deployment_step2_title',
      descriptionKey: 'home_deployment_step2_description',
    },
    {
      icon: Rocket,
      titleKey: 'home_deployment_step3_title',
      descriptionKey: 'home_deployment_step3_description',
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
          <GithubIcon size={14} class="text-pink-400" />
          <span class="text-xs font-medium text-pink-400 uppercase tracking-wider">
            {t(m.home_deployment_badge)}
          </span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html t(m.home_deployment_title, {
            minutes: `<span class="text-pink-400">${t(m.home_deployment_title_minutes)}</span>`,
          })}
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          {t(m.home_deployment_subtitle)}
        </p>
      </div>

      <!-- Two Cards Side by Side -->
      <div
        class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4"
        use:scrollReveal={{ stagger: 60, staggerSelector: '.deploy-card', duration: 600 }}
      >
        <!-- Left Card: Steps -->
        <div class="deploy-card card-base bg-base-100/80 backdrop-blur border border-base-300/50">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">
              {t(m.home_deployment_steps_heading)}
            </h3>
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
                      <span class="font-semibold text-sm">
                        {t(
                          m[step.titleKey as keyof typeof m] as (
                            inputs?: Record<string, unknown>,
                            options?: Record<string, unknown>
                          ) => string
                        )}
                      </span>
                    </div>
                    <p class="text-xs text-base-content/60">
                      {t(
                        m[step.descriptionKey as keyof typeof m] as (
                          inputs?: Record<string, unknown>,
                          options?: Record<string, unknown>
                        ) => string
                      )}
                    </p>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <!-- Right Card: Workflow Diagram -->
        <div class="deploy-card card-base bg-base-100/80 backdrop-blur border border-base-300/50">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2">
              {t(m.home_deployment_workflow_heading)}
            </h3>
            <div class="workflow-diagram flex items-center justify-center gap-2 flex-wrap">
              <!-- GitHub -->
              <div
                class="workflow-node"
                use:tooltip={{ text: t(m.home_deployment_workflow_github_tooltip), delay: 300 }}
              >
                <GithubIcon size={24} />
                <span>{t(m.home_deployment_workflow_github_label)}</span>
              </div>
              <div class="workflow-arrow-h">→</div>

              <!-- Actions -->
              <div
                class="workflow-node"
                use:tooltip={{ text: t(m.home_deployment_workflow_actions_tooltip), delay: 300 }}
              >
                <GitBranch size={24} />
                <span>{t(m.home_deployment_workflow_actions_label)}</span>
              </div>
              <div class="workflow-arrow-h">→</div>

              <!-- Terraform -->
              <div
                class="workflow-node workflow-node-sm"
                use:tooltip={{ text: t(m.home_deployment_workflow_terraform_tooltip), delay: 300 }}
              >
                <Layers size={22} />
                <span>{t(m.home_deployment_workflow_terraform_label)}</span>
              </div>
              <span class="text-base-content/40 text-sm">+</span>

              <!-- Wrangler -->
              <div
                class="workflow-node workflow-node-sm"
                use:tooltip={{ text: t(m.home_deployment_workflow_wrangler_tooltip), delay: 300 }}
              >
                <Package size={22} />
                <span>{t(m.home_deployment_workflow_wrangler_label)}</span>
              </div>
              <div class="workflow-arrow-h">→</div>

              <!-- Live -->
              <div
                class="workflow-node workflow-node-live"
                use:tooltip={{ text: t(m.home_deployment_workflow_live_tooltip), delay: 300 }}
              >
                <Zap size={24} />
                <span class="font-semibold">{t(m.home_deployment_workflow_live_label)}</span>
              </div>
            </div>
            <div>
              <p>
                {t(m.home_deployment_workflow_description)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- CTA Card -->
      <div
        class="card-base bg-gradient-to-r from-pink-400/10 via-pink-400/5 to-pink-400/10 backdrop-blur border border-pink-400/20"
        use:scrollReveal={{ duration: 600, delay: 100 }}
      >
        <div class="card-body p-6 flex flex-row items-center justify-between">
          <div>
            <h3 class="font-bold text-lg mb-1">{t(m.home_deployment_cta_title)}</h3>
            <p class="text-sm text-base-content/60">
              {t(m.home_deployment_cta_description)}
            </p>
          </div>
          <a
            href="https://github.com/lissy93/pixelflare"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-pink-400 gap-2"
          >
            <GithubIcon size={18} />
            {t(m.home_deployment_cta_button)}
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

  @media (prefers-reduced-motion: reduce) {
    .workflow-node {
      transition: none;
    }
    .workflow-node:hover {
      transform: none;
    }
  }
</style>
