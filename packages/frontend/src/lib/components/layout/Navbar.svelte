<script lang="ts">
  import { page } from '$app/stores';
  import { beforeNavigate } from '$app/navigation';
  import { authStore } from '$lib/stores/auth.svelte';
  import { themeStore } from '$lib/stores/theme.svelte';
  import {
    Moon,
    Sun,
    Menu,
    X,
    Telescope,
    FileText,
    Scale,
    Code2,
    Github as GithubIcon,
  } from 'lucide-svelte';
  import { onMount } from 'svelte';
  import type { DocManifest } from '@pixflare/shared';
  import docsManifestRaw from '@pixflare/shared/docs-manifest.json';
  import {
    groupDocsBySection,
    getOverviewPages,
    getLegalPages,
    isActiveRoute,
  } from '$lib/utils/docs-nav';
  import { t, m } from '$lib/utils/language';

  const { transparent = false, hideOnTop = false } = $props();

  const docsManifest = docsManifestRaw as DocManifest;
  const overviewPages = getOverviewPages(docsManifest);
  const legalPages = getLegalPages(docsManifest);
  const docsSections = groupDocsBySection(docsManifest, ['Deploy', 'Develop', 'Usage']);

  const currentPath = $derived($page.url.pathname);

  let isVisible = $state(false);
  let mobileMenuOpen = $state(false);
  let aboutDropdownOpen = $state(false);
  let docsDropdownOpen = $state(false);
  let legalDropdownOpen = $state(false);

  $effect(() => {
    isVisible = !hideOnTop;
  });

  let aboutHoverTimeout: ReturnType<typeof setTimeout> | null = null;
  let docsHoverTimeout: ReturnType<typeof setTimeout> | null = null;
  let legalHoverTimeout: ReturnType<typeof setTimeout> | null = null;

  const navBackground = $derived(
    hideOnTop
      ? isVisible
        ? 'bg-base-100/65 backdrop-blur-lg'
        : 'bg-transparent'
      : transparent
        ? 'bg-transparent'
        : 'bg-base-100/25 backdrop-blur-lg'
  );

  function closeAllDropdowns() {
    aboutDropdownOpen = false;
    docsDropdownOpen = false;
    legalDropdownOpen = false;
    mobileMenuOpen = false;
  }

  function handleAboutHover(isEntering: boolean) {
    if (aboutHoverTimeout) {
      clearTimeout(aboutHoverTimeout);
      aboutHoverTimeout = null;
    }

    if (isEntering) {
      docsDropdownOpen = false;
      legalDropdownOpen = false;
      aboutDropdownOpen = true;
    } else {
      aboutHoverTimeout = setTimeout(() => {
        aboutDropdownOpen = false;
      }, 1000);
    }
  }

  function handleDocsHover(isEntering: boolean) {
    if (docsHoverTimeout) {
      clearTimeout(docsHoverTimeout);
      docsHoverTimeout = null;
    }

    if (isEntering) {
      aboutDropdownOpen = false;
      legalDropdownOpen = false;
      docsDropdownOpen = true;
    } else {
      docsHoverTimeout = setTimeout(() => {
        docsDropdownOpen = false;
      }, 1000);
    }
  }

  function handleLegalHover(isEntering: boolean) {
    if (legalHoverTimeout) {
      clearTimeout(legalHoverTimeout);
      legalHoverTimeout = null;
    }

    if (isEntering) {
      aboutDropdownOpen = false;
      docsDropdownOpen = false;
      legalDropdownOpen = true;
    } else {
      legalHoverTimeout = setTimeout(() => {
        legalDropdownOpen = false;
      }, 1000);
    }
  }

  beforeNavigate(() => {
    closeAllDropdowns();
  });

  onMount(() => {
    if (!hideOnTop) return;

    const handleScroll = () => {
      const scrollThreshold = window.innerHeight * 0.3;
      isVisible = window.scrollY > scrollThreshold;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  });
</script>

<nav
  class="navbar {navBackground} shadow-sm transition-all duration-300"
  class:navbar-hidden={!isVisible}
>
  <!-- Mobile Menu Button & Logo -->
  <div class="navbar-start">
    <button
      class="btn btn-ghost lg:hidden"
      onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
      aria-label={t(mobileMenuOpen ? m.navbar_close_menu : m.navbar_menu)}
      aria-expanded={mobileMenuOpen}
    >
      {#if mobileMenuOpen}
        <X class="w-5 h-5" />
      {:else}
        <Menu class="w-5 h-5" />
      {/if}
    </button>
    <a href="/" class="btn btn-ghost text-xl font-semibold">Pixelflare</a>
  </div>

  <!-- Desktop Navigation -->
  <div class="navbar-center hidden lg:flex">
    <ul class="menu menu-horizontal px-1 gap-1">
      <!-- About Dropdown -->
      <li onmouseenter={() => handleAboutHover(true)} onmouseleave={() => handleAboutHover(false)}>
        <details bind:open={aboutDropdownOpen}>
          <summary class="hover:bg-base-200 transition-colors duration-200 gap-2">
            <Telescope class="w-4 h-4" />
            {t(m.navbar_about)}
          </summary>
          <ul
            class="dropdown-content menu bg-base-100 rounded-box z-50 w-64 p-2 shadow-lg border border-base-300 max-h-[70vh] overflow-y-auto"
          >
            {#each overviewPages as page}
              <li>
                <a
                  href="/docs{page.url}"
                  class="flex items-center gap-2 {isActiveRoute(page.url, currentPath)
                    ? 'active bg-base-300'
                    : ''}"
                >
                  <span class="flex-1">{page.title}</span>
                </a>
              </li>
            {/each}
          </ul>
        </details>
      </li>

      <!-- Docs Dropdown (Mega Menu) -->
      <li onmouseenter={() => handleDocsHover(true)} onmouseleave={() => handleDocsHover(false)}>
        <details bind:open={docsDropdownOpen}>
          <summary class="hover:bg-base-200 transition-colors duration-200 gap-2">
            <FileText class="w-4 h-4" />
            {t(m.navbar_docs)}
          </summary>
          <ul
            class="dropdown-content menu bg-base-100 rounded-box z-50 p-4 shadow-lg border border-base-300 w-[90vw] md:w-[700px] max-w-[700px] max-h-[70vh] overflow-y-auto"
          >
            <div class="grid grid-cols-3 gap-6">
              {#each docsSections as section}
                <div>
                  <li class="menu-title">
                    <span class="text-base font-bold">{section.name}</span>
                  </li>
                  {#each section.subsections as subsection}
                    {#if subsection.pages.length === 1}
                      <li>
                        <a
                          href="/docs{subsection.pages[0].url}"
                          class="flex items-center gap-2 {isActiveRoute(
                            subsection.pages[0].url,
                            currentPath
                          )
                            ? 'active bg-base-300'
                            : ''}"
                        >
                          <span class="flex-1">{subsection.pages[0].title}</span>
                        </a>
                      </li>
                    {:else}
                      <li class="menu-title mt-2">
                        <span class="text-xs opacity-70">{subsection.name}</span>
                      </li>
                      {#each subsection.pages.slice(0, 6) as page}
                        <li>
                          <a
                            href="/docs{page.url}"
                            class="flex items-center gap-2 text-sm {isActiveRoute(
                              page.url,
                              currentPath
                            )
                              ? 'active bg-base-300'
                              : ''}"
                          >
                            <span class="flex-1">{page.title}</span>
                          </a>
                        </li>
                      {/each}
                      {#if subsection.pages.length > 6}
                        <li>
                          <a href="/docs/sitemap" class="text-xs opacity-60 italic">
                            {t(m.navbar_more, { count: subsection.pages.length - 6 })}
                          </a>
                        </li>
                      {/if}
                    {/if}
                  {/each}
                </div>
              {/each}
            </div>
          </ul>
        </details>
      </li>

      <!-- Legal Dropdown -->
      <li onmouseenter={() => handleLegalHover(true)} onmouseleave={() => handleLegalHover(false)}>
        <details bind:open={legalDropdownOpen}>
          <summary class="hover:bg-base-200 transition-colors duration-200 gap-2">
            <Scale class="w-4 h-4" />
            {t(m.navbar_legal)}
          </summary>
          <ul
            class="dropdown-content menu bg-base-100 rounded-box z-50 w-64 p-2 shadow-lg border border-base-300 max-h-[70vh] overflow-y-auto"
          >
            {#each legalPages as page}
              <li>
                <a
                  href="/docs{page.url}"
                  class="text-sm {isActiveRoute(page.url, currentPath) ? 'active bg-base-300' : ''}"
                >
                  {page.title}
                </a>
              </li>
            {/each}
          </ul>
        </details>
      </li>

      <!-- API Docs Link -->
      <li>
        <a
          href="https://pixelflare.cc/api/v1/docs"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:bg-base-200 transition-colors duration-200 gap-2"
        >
          <Code2 class="w-4 h-4" />
          {t(m.navbar_api)}
        </a>
      </li>

      <!-- GitHub Link -->
      <li>
        <a
          href="https://github.com/lissy93/pixelflare"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:bg-base-200 transition-colors duration-200 gap-2"
        >
          <GithubIcon class="w-4 h-4" />
          {t(m.navbar_github)}
        </a>
      </li>
    </ul>
  </div>

  <!-- Right Side: Theme Toggle & Get Started -->
  <div class="navbar-end gap-2">
    <button
      class="btn btn-ghost btn-circle"
      onclick={() => themeStore.toggle()}
      aria-label={t(m.navbar_toggle_theme)}
    >
      {#if themeStore.effective === 'light'}
        <Moon class="w-5 h-5" />
      {:else}
        <Sun class="w-5 h-5" />
      {/if}
    </button>

    {#if authStore.isAuthenticated}
      <a href="/app" class="btn btn-primary btn-sm hidden lg:flex">{t(m.navbar_dashboard)}</a>
    {:else}
      <a href="/app" class="btn btn-primary btn-sm hidden lg:flex">{t(m.navbar_get_started)}</a>
    {/if}
  </div>
</nav>

<!-- Mobile Drawer -->
{#if mobileMenuOpen}
  <div class="fixed inset-0 z-[100] lg:hidden">
    <!-- Backdrop -->
    <div
      class="absolute inset-0 bg-black/50 backdrop-blur-sm"
      onclick={() => (mobileMenuOpen = false)}
      onkeydown={(e) => e.key === 'Enter' && (mobileMenuOpen = false)}
      role="button"
      tabindex="-1"
      aria-label={t(m.navbar_close_menu)}
    ></div>

    <!-- Drawer Content -->
    <div
      class="absolute left-0 top-0 bottom-0 w-full sm:w-80 bg-base-100 shadow-2xl overflow-y-auto"
    >
      <div
        class="p-4 border-b border-base-300 flex items-center justify-between sticky top-0 bg-base-100 z-10"
      >
        <span class="text-lg font-bold">{t(m.navbar_menu)}</span>
        <button
          class="btn btn-ghost btn-sm btn-circle"
          onclick={() => (mobileMenuOpen = false)}
          aria-label={t(m.navbar_close_menu)}
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <div class="p-4 space-y-2">
        <!-- Get Started (Mobile) -->
        {#if authStore.isAuthenticated}
          <a href="/app" class="btn btn-primary w-full">{t(m.navbar_dashboard)}</a>
        {:else}
          <a href="/app" class="btn btn-primary w-full">{t(m.navbar_get_started)}</a>
        {/if}

        <!-- About Section -->
        <details class="collapse collapse-arrow bg-base-200 rounded-box">
          <summary class="collapse-title font-semibold">{t(m.navbar_about)}</summary>
          <div class="collapse-content space-y-1 pl-4">
            {#each overviewPages as page}
              <a
                href="/docs{page.url}"
                class="flex items-center gap-2 p-2 hover:bg-base-300 rounded transition-colors duration-200 {isActiveRoute(
                  page.url,
                  currentPath
                )
                  ? 'bg-base-300 font-semibold'
                  : ''}"
              >
                <span>{page.title}</span>
              </a>
            {/each}
          </div>
        </details>

        <!-- Docs Sections -->
        {#each docsSections as section}
          <details class="collapse collapse-arrow bg-base-200 rounded-box">
            <summary class="collapse-title font-semibold">{section.name}</summary>
            <div class="collapse-content space-y-2 pl-4">
              {#each section.subsections as subsection}
                {#if subsection.pages.length === 1}
                  <a
                    href="/docs{subsection.pages[0].url}"
                    class="flex items-center gap-2 p-2 hover:bg-base-300 rounded transition-colors duration-200 {isActiveRoute(
                      subsection.pages[0].url,
                      currentPath
                    )
                      ? 'bg-base-300 font-semibold'
                      : ''}"
                  >
                    <span>{subsection.pages[0].title}</span>
                  </a>
                {:else}
                  <details class="collapse collapse-arrow bg-base-100 rounded-box">
                    <summary class="collapse-title text-sm font-medium">{subsection.name}</summary>
                    <div class="collapse-content space-y-1 pl-2">
                      {#each subsection.pages as page}
                        <a
                          href="/docs{page.url}"
                          class="flex items-center gap-2 p-2 text-sm hover:bg-base-200 rounded transition-colors duration-200 {isActiveRoute(
                            page.url,
                            currentPath
                          )
                            ? 'bg-base-200 font-semibold'
                            : ''}"
                        >
                          <span>{page.title}</span>
                        </a>
                      {/each}
                    </div>
                  </details>
                {/if}
              {/each}
            </div>
          </details>
        {/each}

        <!-- Legal Section (Mobile) -->
        <details class="collapse collapse-arrow bg-base-200 rounded-box">
          <summary class="collapse-title font-semibold">{t(m.navbar_legal)}</summary>
          <div class="collapse-content space-y-1 pl-4">
            {#each legalPages as page}
              <a
                href="/docs{page.url}"
                class="block p-2 text-sm hover:bg-base-200 rounded transition-colors duration-200 {isActiveRoute(
                  page.url,
                  currentPath
                )
                  ? 'bg-base-200 font-semibold'
                  : ''}"
              >
                {page.title}
              </a>
            {/each}
          </div>
        </details>

        <!-- API Link (Mobile) -->
        <a
          href="https://pixelflare.cc/api/v1/docs"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-outline w-full"
        >
          {t(m.navbar_api_reference)}
        </a>

        <!-- GitHub Link (Mobile) -->
        <a
          href="https://github.com/lissy93/pixelflare"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-outline w-full"
        >
          {t(m.navbar_github)}
        </a>
      </div>
    </div>
  </div>
{/if}

<style>
  .navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 50;
  }

  .navbar-hidden {
    transform: translateY(-100%);
  }

  details[open] > summary {
    background-color: hsl(var(--b2));
  }
</style>
