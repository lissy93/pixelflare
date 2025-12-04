<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import {
    ExternalLink,
    Book,
    Github,
    Heart,
    HeadphonesIcon,
    Laugh,
    Mail,
    Bug,
  } from 'lucide-svelte';
  import { fadeIn } from '$lib/actions/fadeIn';
  import type { ComponentType } from 'svelte';
  import type { Icon } from 'lucide-svelte';
  import {
    SITE,
    LINKS,
    LICENSE,
    SUPPORT,
    PROFILE,
    OTHER_APPS,
    GITHUB_ISSUES,
  } from '@pixflare/config';
  import { getSystemStatus } from '$lib/api/client';

  let version = $state<string>('');

  const links = [
    { label: 'Docs', href: LINKS.docs, icon: Book, class: 'btn-primary' },
    { label: 'GitHub', href: LINKS.github, icon: Github, class: 'btn-secondary' },
  ];

  onMount(async () => {
    try {
      const status = await getSystemStatus();
      version = status.app.version;
    } catch {
      /* couldn't get app version. */
    }
  });

  const colorMap = {
    pink: {
      bg: 'bg-pink-500/10',
      border: 'border-pink-500/20',
      text: 'text-pink-400',
      btn: 'bg-pink-400 text-black',
    },
    teal: {
      bg: 'bg-teal-500/10',
      border: 'border-teal-500/20',
      text: 'text-teal-300',
      btn: 'bg-teal-400 text-black',
    },
    blue: {
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
      text: 'text-blue-400',
      btn: 'bg-blue-400 text-black',
    },
    amber: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      text: 'text-amber-400',
      btn: 'bg-amber-400 text-black',
    },
  };
</script>

<PageMeta route="settings-info" />

{#snippet ctaBlock(
  title: string,
  description: string,
  buttonLabel: string,
  href: string,
  icon: ComponentType<Icon>,
  color: keyof typeof colorMap,
  hide: boolean = false
)}
  {@const colors = colorMap[color]}
  {@const Icon = icon}
  <div class="rounded-lg {colors.bg} border {colors.border} p-4 space-y-3 {hide ? 'hidden' : ''}">
    <div class="text-center">
      <p class="font-semibold {colors.text}">{title}</p>
      <p class="text-sm text-base-content/80 mt-1">{description}</p>
    </div>
    <div class="flex justify-center">
      <a {href} target="_blank" rel="noopener noreferrer" class="btn {colors.btn} btn-sm gap-2">
        <Icon class="w-4 h-4" />
        {buttonLabel}
        <ExternalLink class="w-3 h-3" />
      </a>
    </div>
  </div>
{/snippet}

{#snippet multiButtonCta(
  title: string,
  description: string,
  buttons: Array<{ label: string; href: string; icon: ComponentType<Icon> }>,
  color: keyof typeof colorMap
)}
  {@const colors = colorMap[color]}
  <div class="rounded-lg {colors.bg} border {colors.border} p-4 space-y-3">
    <div class="text-center">
      <p class="font-semibold {colors.text}">{title}</p>
      <p class="text-sm text-base-content/80 mt-1">{description}</p>
    </div>
    <div class="flex justify-center gap-3">
      {#each buttons as { label, href, icon: Icon }}
        <a {href} target="_blank" rel="noopener noreferrer" class="btn {colors.btn} btn-sm gap-2">
          <Icon class="w-4 h-4" />
          {label}
          <ExternalLink class="w-3 h-3" />
        </a>
      {/each}
    </div>
  </div>
{/snippet}

<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
  <!-- About Card -->
  <div use:fadeIn class="lg:col-span-2">
    <SettingsCard>
      <div class="space-y-4">
        <div class="flex justify-center">
          <div class="rounded-lg overflow-hidden border border-base-300">
            <img
              src="/icon-192.png"
              alt="{SITE.title} Logo"
              class="w-32 h-32 rounded-full object-contain bg-base-200"
            />
          </div>
        </div>

        <div class="text-center space-y-4">
          <h3 class="text-2xl font-bold">
            {SITE.title}
            {#if version}
              <span class="text-base-content/50 font-normal text-lg ml-2">v{version}</span>
            {/if}
          </h3>
          <p class="text-base-content/90 max-w-xl mx-auto">{SITE.descriptionLong}</p>
        </div>

        <div class="flex justify-center gap-3">
          {#each links as { label, href, icon: Icon, class: btnClass }}
            <a
              {href}
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-outline {btnClass} btn-sm gap-2"
            >
              <Icon class="w-4 h-4" />
              {label}
              <ExternalLink class="w-3 h-3" />
            </a>
          {/each}
        </div>

        <div class="pt-4 border-t border-base-300 text-center">
          <p class="text-sm text-base-content/60">
            <a
              href={LINKS.homepage}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary"
              >{SITE.title}
            </a>
            is licensed under
            <a
              href={LICENSE.url}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary">{LICENSE.name}</a
            >
            ©
            <a
              href={LICENSE.authorUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary">{LICENSE.author}</a
            >
            {LICENSE.date}
          </p>
        </div>
      </div>
    </SettingsCard>
    <hr class="mt-6 mb-3 border-base-content opacity-20" />
  </div>

  <!-- Support Card -->
  <div use:fadeIn={{ delay: 800, duration: 600 }}>
    <SettingsCard
      title="Support"
      description="Support is offered to paying customers and GitHub Sponsors."
      icon={HeadphonesIcon}
    >
      <div class="space-y-4">
        {@render ctaBlock(
          'Get in Touch',
          'For support inquiries, feature requests, or general questions, reach out via email.',
          'Send Email',
          `mailto:${SUPPORT.email}`,
          Mail,
          'blue'
        )}

        <hr class="my-4 border-base-content opacity-20" />

        <p class="text-base-content/70">
          For self-hosted users, we have comprehensive docs. Found a bug? Please open an issue on
          GitHub.
        </p>

        {@render multiButtonCta(
          'Community Support',
          'Access documentation and report issues',
          [
            { label: 'Docs', href: LINKS.docs, icon: Book },
            { label: 'Report Bug', href: GITHUB_ISSUES.url, icon: Bug },
          ],
          'amber'
        )}
      </div>
    </SettingsCard>
  </div>

  <!-- Sponsor Card -->
  <div use:fadeIn={{ delay: 900, duration: 600 }}>
    <SettingsCard
      title="Sponsor"
      description="Pixelflare was made possible by the kind support of our sponsors. If you're finding Pixelflare useful, consider sponsoring us on GitHub to help fund ongoing development and maintenance costs"
      icon={Heart}
    >
      <div class="space-y-4">
        <!-- Profile -->
        <a
          href={PROFILE.sponsorUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="block rounded-lg border border-base-300 bg-base-100 p-4 hover:border-primary transition-colors"
        >
          <div class="flex items-start gap-3">
            <img src={PROFILE.avatar} alt={PROFILE.name} class="w-12 h-12 rounded-full" />
            <div class="flex-1">
              <p class="font-semibold">{PROFILE.name}</p>
              <p class="text-sm text-base-content/60">{PROFILE.username}</p>
              <p class="text-sm text-base-content/70 mt-1">{PROFILE.bio}</p>
            </div>
          </div>
        </a>

        {@render ctaBlock(
          'Every contribution makes a difference',
          'From just $2/month, your support helps us continue to run and maintain Pixelflare for everyone.',
          'Become a Sponsor',
          PROFILE.sponsorUrl,
          Heart,
          'pink'
        )}

        {@render ctaBlock(
          "There's more!",
          "Pixelflare isn't the only app I maintain! If you like this kind of stuff, check out my other open source apps!",
          'lissy93.github.io',
          OTHER_APPS.url,
          Laugh,
          'teal',
          true
        )}
      </div>
    </SettingsCard>
  </div>
</div>
