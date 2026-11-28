<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { ExternalLink, Book, Heart, HeadphonesIcon, Laugh, Mail, Bug } from '@lucide/svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { fadeIn } from '$lib/actions/fadeIn';
  import type { Component } from 'svelte';
  import { t, m } from '$lib/utils/language';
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
    { label: t(m.settings_info_docs), href: LINKS.docs, icon: Book, class: 'btn-primary' },
    {
      label: t(m.settings_info_github),
      href: LINKS.github,
      icon: GithubIcon,
      class: 'btn-secondary',
    },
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
  icon: Component,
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
  buttons: { label: string; href: string; icon: Component }[],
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
    <SettingsCard id="info-about">
      <div class="space-y-4">
        <div class="flex justify-center">
          <div class="rounded-lg overflow-hidden border border-base-300">
            <img
              src="/icons/icon-192x192.png"
              alt={`${SITE.title} ${t(m.common_logo)}`}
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
            >
              {SITE.title}
            </a>
            {t(m.settings_info_licensed_under)}
            <a
              href={LICENSE.url}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary"
            >
              {LICENSE.name}
            </a>
            ©
            <a
              href={LICENSE.authorUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="link link-primary"
            >
              {LICENSE.author}
            </a>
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
      id="info-support"
      title={t(m.settings_info_support)}
      description={t(m.settings_info_support_description)}
      icon={HeadphonesIcon}
    >
      <div class="space-y-4">
        {@render ctaBlock(
          t(m.settings_info_get_in_touch),
          t(m.settings_info_get_in_touch_description),
          t(m.settings_info_send_email),
          `mailto:${SUPPORT.email}`,
          Mail,
          'blue'
        )}

        <hr class="my-4 border-base-content opacity-20" />

        <p class="text-base-content/70">
          {t(m.settings_info_self_hosted_help)}
        </p>

        {@render multiButtonCta(
          t(m.settings_info_community_support),
          t(m.settings_info_community_support_description),
          [
            { label: t(m.settings_info_docs), href: LINKS.docs, icon: Book },
            { label: t(m.settings_info_report_bug), href: GITHUB_ISSUES.url, icon: Bug },
          ],
          'amber'
        )}
      </div>
    </SettingsCard>
  </div>

  <!-- Sponsor Card -->
  <div use:fadeIn={{ delay: 900, duration: 600 }}>
    <SettingsCard
      id="info-sponsor"
      title={t(m.settings_info_sponsor)}
      description={t(m.settings_info_sponsor_description)}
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
          t(m.settings_info_every_contribution),
          t(m.settings_info_contribution_description),
          t(m.settings_info_become_sponsor),
          PROFILE.sponsorUrl,
          Heart,
          'pink'
        )}

        {@render ctaBlock(
          t(m.settings_info_theres_more),
          t(m.settings_info_more_apps_description),
          t(m.settings_info_other_apps_link),
          OTHER_APPS.url,
          Laugh,
          'teal',
          true
        )}
      </div>
    </SettingsCard>
  </div>
</div>
