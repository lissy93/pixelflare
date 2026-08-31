<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import {
    Rocket,
    FileCode,
    BookOpen,
    ListChecks,
    DollarSign,
    Scale,
    Server,
    Code,
    BookMarked,
    HeadphonesIcon,
    Grid3x3,
  } from '@lucide/svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { t, m } from '$lib/utils/language';

  const links = [
    { href: '/app', label: 'Get Started', icon: Rocket, primary: true },
    {
      href: 'https://github.com/lissy93/pixelflare',
      label: 'GitHub',
      icon: GithubIcon,
      external: true,
    },
    { href: '/about/features', label: 'Features', icon: ListChecks },
    { href: '/about/pricing', label: 'Pricing', icon: DollarSign },
    {
      href: 'https://pixelflare.cc/api/v1/docs',
      label: 'API Spec',
      icon: FileCode,
      external: true,
    },
    { href: 'https://pixelflare.cc/docs/', label: 'Documentation', icon: BookOpen, external: true },
    { href: 'https://pixelflare.cc/docs/legal', label: 'Legal', icon: Scale, external: true },
    {
      href: 'https://pixelflare.cc/docs/deploy',
      label: 'Self-hosting Guide',
      icon: Server,
      external: true,
    },
    {
      href: 'https://pixelflare.cc/docs/develop/',
      label: 'Developer Guides',
      icon: Code,
      external: true,
    },
    {
      href: 'https://pixelflare.cc/docs/usage',
      label: 'Usage Guides',
      icon: BookMarked,
      external: true,
    },
    {
      href: 'https://pixelflare.cc/docs/support',
      label: 'Support',
      icon: HeadphonesIcon,
      external: true,
    },
    {
      href: 'http://apps.aliciasykes.com/',
      label: 'More Apps',
      icon: Grid3x3,
      external: true,
    },
  ];
</script>

<PageMeta route="about" />

<div class="flex flex-col min-h-screen">
  <Navbar />

  <main class="flex-1 bg-gradient-to-b from-base-200 to-base-100">
    <div class="container mx-auto px-4 py-12 md:py-20 max-w-5xl">
      <div class="text-center mb-12">
        <h1 class="text-4xl md:text-5xl font-bold mb-4">{t(m.about_aboutPixelflare)}</h1>
        <p class="text-md text-base-content/70 max-w-2xl mx-auto">
          The never-expiring, high-res image hosting solution.<br />
          On-the-fly resizing, custom domains, real-time stats, AI search,<br />automated S3-sync,
          API-enabled, and so much more.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {#each links as link}
          <a
            href={link.href}
            class="btn {link.primary
              ? 'btn-soft btn-primary'
              : 'btn-soft'} justify-start gap-3 h-auto py-3"
            target={link.external ? '_blank' : undefined}
            rel={link.external ? 'noopener noreferrer' : undefined}
          >
            <svelte:component this={link.icon} size={20} />
            <span class="flex-1 text-left">{link.label}</span>
          </a>
        {/each}
      </div>

      <div class="card bg-base-200 backdrop-blur border border-base-300/50">
        <div class="card-body">
          <h2 class="card-title text-2xl mb-4">{t(m.about_whatIsPixelflare)}</h2>
          <p class="text-base-content/80 leading-relaxed">
            Pixelflare is a production-ready, self-hosted image CDN that leverages Cloudflare's
            global edge network. Built for developers who need reliable, fast, and cost-effective
            image hosting without vendor lock-in.
          </p>
          <div class="divider"></div>
          <div class="grid md:grid-cols-2 gap-6">
            <div>
              <h3 class="font-bold mb-2">{t(m.about_openSource)}</h3>
              <p class="text-sm text-base-content/70">
                Fully free MIT-licensed community-driven code. So you can self-host your own
                instance, make edits, or simply trust that there are no hidden agendas.
              </p>
            </div>
            <div>
              <h3 class="font-bold mb-2">{t(m.about_highPerformance)}</h3>
              <p class="text-sm text-base-content/70">
                Images served blazingly fast, from 300+ edge locations worldwide with smart caching
                and automatic transformations.
              </p>
            </div>
            <div>
              <h3 class="font-bold mb-2">{t(m.about_privacyFocused)}</h3>
              <p class="text-sm text-base-content/70">
                Your images, your infrastructure, your control. No third-party tracking or data
                mining.
              </p>
            </div>
            <div>
              <h3 class="font-bold mb-2">{t(m.about_developerFriendly)}</h3>
              <p class="text-sm text-base-content/70">
                Full REST API, comprehensive documentation, and automated deployment workflows.
              </p>
            </div>
            <div>
              <h3 class="font-bold mb-2">{t(m.about_genuinelyAffordable)}</h3>
              <p class="text-sm text-base-content/70">
                You won't find a more cost-effective solution for high-res, never-expiring image
                hosting.
              </p>
            </div>
            <div>
              <h3 class="font-bold mb-2">Feature-Packed</h3>
              <p class="text-sm text-base-content/70">
                Everything you'll ever need: on-the-fly resizing, AI search, real-time stats, custom
                domains, backups, and so much more.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>

  <Footer />
</div>
