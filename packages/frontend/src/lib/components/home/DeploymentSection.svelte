<script lang="ts">
  import {
    GitFork,
    Key,
    Rocket,
    GitBranch,
    Layers,
    Package,
    Zap,
    ArrowRight,
  } from '@lucide/svelte';
  import { LINKS } from '@pixflare/config';
  import CtaStrip from '$lib/components/home/CtaStrip.svelte';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { t, m } from '$lib/utils/language';

  const steps = [
    {
      icon: GitFork,
      title: t(m.home_deployment_step1_title),
      description: t(m.home_deployment_step1_description),
    },
    {
      icon: Key,
      title: t(m.home_deployment_step2_title),
      description: t(m.home_deployment_step2_description),
    },
    {
      icon: Rocket,
      title: t(m.home_deployment_step3_title),
      description: t(m.home_deployment_step3_description),
    },
  ];

  const pipeline = [
    {
      icon: GithubIcon,
      label: t(m.home_deployment_workflow_github_label),
      tip: t(m.home_deployment_workflow_github_tooltip),
    },
    {
      icon: GitBranch,
      label: t(m.home_deployment_workflow_actions_label),
      tip: t(m.home_deployment_workflow_actions_tooltip),
    },
    {
      icon: Layers,
      label: t(m.home_deployment_workflow_terraform_label),
      tip: t(m.home_deployment_workflow_terraform_tooltip),
    },
    {
      icon: Package,
      label: t(m.home_deployment_workflow_wrangler_label),
      tip: t(m.home_deployment_workflow_wrangler_tooltip),
    },
    {
      icon: Zap,
      label: t(m.home_deployment_workflow_live_label),
      tip: t(m.home_deployment_workflow_live_tooltip),
    },
  ];
</script>

<section id="deployment" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead num="06" tab={t(m.home_deployment_badge)} subtitle={t(m.home_deployment_subtitle)}>
      {#snippet title()}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html t(m.home_deployment_title, {
          minutes: `<span class="pf-hl">${t(m.home_deployment_title_minutes)}</span>`,
        })}
      {/snippet}
    </StepHead>

    <div class="spread">
      <div class="pf-sheet steps">
        <span class="pf-sheet-tab">{t(m.home_deployment_steps_heading)}</span>
        <ol>
          {#each steps as step, i (step.title)}
            {@const Icon = step.icon}
            <li>
              <span class="sub-num">{i + 1}</span>
              <div>
                <div class="step-title">
                  <Icon size={16} strokeWidth={2.5} />
                  {step.title}
                </div>
                <p class="pf-muted">{step.description}</p>
              </div>
            </li>
          {/each}
        </ol>
      </div>

      <div class="pf-sheet flow">
        <span class="pf-sheet-tab pf-sheet-tab--red">{t(m.home_deployment_workflow_heading)}</span>
        <ol class="pipeline">
          {#each pipeline as node, i (node.label)}
            {@const Icon = node.icon}
            <li>
              <div
                class="node"
                class:node--live={i === pipeline.length - 1}
                use:tooltip={{ text: node.tip, delay: 250 }}
              >
                <Icon size={22} strokeWidth={2.25} />
                <span>{node.label}</span>
              </div>
              {#if i < pipeline.length - 1}
                <ArrowRight class="link" size={18} strokeWidth={2.5} aria-hidden="true" />
              {/if}
            </li>
          {/each}
        </ol>
        <p class="flow-text pf-muted">{t(m.home_deployment_workflow_description)}</p>
      </div>
    </div>

    <CtaStrip
      title={t(m.home_deployment_cta_title)}
      description={t(m.home_deployment_cta_description)}
      href={LINKS.github}
      label={t(m.home_deployment_cta_button)}
      icon={GithubIcon}
    />
  </div>
</section>

<style>
  .spread {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: 1.5rem;
    align-items: stretch;
  }

  .steps,
  .flow {
    padding: 2.5rem 1.5rem 1.5rem;
  }

  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .steps ol {
    display: grid;
    gap: 1.25rem;
  }

  .steps li {
    display: flex;
    gap: 0.9rem;
    align-items: flex-start;
  }

  .sub-num {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 10px;
    border: var(--pf-line) solid var(--pf-ink);
    background: var(--pf-red);
    color: var(--pf-fixed-paper);
    font-weight: 900;
    font-size: 1.05rem;
  }

  .step-title {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    font-weight: 700;
    padding-top: 0.35rem;
  }

  .steps p,
  .flow-text {
    margin: 0.2rem 0 0;
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .pipeline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 1.25rem;
  }

  .pipeline li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .node {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    min-width: 5.25rem;
    padding: 0.75rem 0.6rem;
    border: var(--pf-line) solid var(--pf-ink);
    border-radius: var(--pf-radius-sm);
    background: color-mix(in srgb, var(--pf-sky) 30%, var(--pf-paper));
    font-size: 0.78rem;
    font-weight: 700;
    cursor: default;
  }

  .node--live {
    background: var(--pf-yellow);
    color: var(--pf-fixed-ink);
  }

  .pipeline :global(.link) {
    color: var(--pf-red);
  }

  .flow-text {
    margin-top: 0.5rem;
  }

  @media (max-width: 900px) {
    .spread {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 640px) {
    .pipeline,
    .pipeline li {
      flex-direction: column;
      align-items: stretch;
    }
    .node {
      flex-direction: row;
      justify-content: flex-start;
      gap: 0.75rem;
      padding: 0.6rem 0.9rem;
    }
    .pipeline :global(.link) {
      align-self: center;
      transform: rotate(90deg);
    }
    :global([dir='rtl']) .pipeline :global(.link) {
      transform: rotate(-90deg);
    }
  }
</style>
