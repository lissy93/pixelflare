<script lang="ts">
  import type { DocManifest } from '@pixflare/shared';
  import docsManifestRaw from '@pixflare/shared/docs-manifest.json';
  import { HandMetal, Heart } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  const docsManifest = docsManifestRaw as DocManifest;

  const deployDocs = docsManifest.pages
    .filter((page) => page.featured && page.section === 'Deploy' && page.title !== 'Untitled')
    .slice(0, 6);

  const legalDocs = docsManifest.pages
    .filter((page) => page.section === 'Legal' && page.title !== 'Untitled')
    .sort((a, b) => a.title.localeCompare(b.title));

  // Future: Learn section articles
  // const learnDocs = docsManifest.pages.filter((page) => page.learn).slice(0, 6);
</script>

<footer class="footer footer-center bg-base-200 text-base-content flex flex-col gap-0">
  <div class="w-full px-8 pt-6 pb-4">
    <div class="grid w-full grid-cols-1 sm:grid-cols-2 gap-8 md:grid-cols-4">
      <!-- Product Section -->
      <nav class="flex flex-col gap-1 items-start">
        <h6 class="footer-title">{t(m.footer_product)}</h6>
        <a href="/docs/overview" class="link link-hover">{t(m.footer_what_is_pixelflare)}</a>
        <a href="/docs/overview/features" class="link link-hover">{t(m.footer_features)}</a>
        <a href="/docs/overview/comparison" class="link link-hover">{t(m.footer_comparison)}</a>
        <a href="/docs/overview/faq" class="link link-hover">{t(m.footer_faq)}</a>
        <a href="/about" class="link link-hover">{t(m.footer_about)}</a>
      </nav>

      <!-- Deploy Section (Dynamic - Featured Deploy Docs) -->
      {#if deployDocs.length > 0}
        <nav class="flex flex-col gap-1 items-start">
          <h6 class="footer-title">{t(m.footer_deploy)}</h6>
          {#each deployDocs as doc}
            <a href="/docs{doc.url}" class="link link-hover">{doc.title}</a>
          {/each}
        </nav>
      {/if}

      <!-- Links Section -->
      <nav class="flex flex-col gap-1 items-start">
        <h6 class="footer-title">{t(m.footer_links)}</h6>
        <a href="/app" class="link link-hover">{t(m.footer_login_app)}</a>
        <a
          href="https://github.com/lissy93/pixelflare"
          class="link link-hover"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t(m.footer_github)}
        </a>
        <a href="/docs" class="link link-hover">{t(m.footer_documentation)}</a>
        <a
          href="https://pixelflare.cc/api/v1/docs"
          class="link link-hover"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t(m.footer_api_spec)}
        </a>
        <a
          href="https://apps.aliciasykes.com"
          class="link link-hover"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t(m.footer_more_apps)}
        </a>
      </nav>

      <!-- Legal Section (Fully Dynamic - All Legal Docs) -->
      {#if legalDocs.length > 0}
        <nav class="flex flex-col gap-1 items-start">
          <h6 class="footer-title">{t(m.footer_legal)}</h6>
          {#each legalDocs as doc}
            <a href="/docs{doc.url}" class="link link-hover">{doc.title}</a>
          {/each}
        </nav>
      {/if}
    </div>
  </div>

  <aside
    class="w-full border-t border-base-300 mt-3 flex flex-wrap flex-col-reverse sm:flex-row justify-between bg-base-300 p-4"
  >
    <div class="flex flex-row justify-start gap-4 items-center">
      <img
        width="64"
        class="filter grayscale-[0.9] w-16"
        src="https://pixelflare.cc/alicia/pixelflare/logo-small-transparent/w128"
        alt={t(m.about_pixelflareLogoAlt)}
      />
      <div class="flex flex-col text-left opacity-50">
        <p>{t(m.footer_copyright)}</p>
        <p>{t(m.footer_trademark)}</p>
        <p>{t(m.footer_open_source)}</p>
      </div>
    </div>
    <div
      class="py-1 px-2 bg-none hover:bg-indigo-400/10 rounded-lg flex gap-4 items-center opacity-80 hover:opacity-100 transition-all duration-200 ease-in-out mb-2 sm:mb-0 w-full sm:w-auto justify-start"
    >
      <a href="https://github.com/lissy93" target="_blank" rel="noopener noreferrer">
        <img
          src="https://github.com/lissy93.png"
          width="64"
          height="64"
          class="rounded-lg"
          alt={t(m.footer_lissyOnGithub)}
        />
      </a>
      <div class="">
        <p>
          {t(m.footer_built_with, { author: '' })}<a
            href="https://github.com/lissy93"
            target="_blank"
            rel="noopener noreferrer"
            class="underline"
          >
            {t(m.footer_aliciaSykes)}
          </a>
        </p>
        <p>
          {t(m.footer_made_possible)}<a
            href="https://pixelflare.cc/docs/overview/attributions"
            class="underline hover:text-pink-400 transition-colors"
            aria-label="View sponsors and attributions"
          >
            {t(m.footer_kind_sponsors)}
          </a>.
        </p>
        <div class="flex gap-2 mt-2">
          <a
            class="btn btn-xs text-black bg-pink-400 hover:bg-pink-300 transition-colors duration-200 ease-in-out"
            target="_blank"
            rel="noopener noreferrer"
            href="https://github.com/sponsors/lissy93"
          >
            <Heart class="w-3 h-3" />
            {t(m.footer_sponsor)}
          </a>
          <a
            class="btn btn-xs text-black bg-cyan-400 hover:bg-cyan-300 transition-colors duration-200 ease-in-out"
            target="_blank"
            rel="noopener noreferrer"
            href="https://apps.aliciasykes.com"
          >
            <HandMetal class="w-3 h-3" />
            {t(m.footer_more_apps)}
          </a>
        </div>
      </div>
    </div>
    <!-- <div class="flex flex-col">
      <p>{t(m.footer_developedBy)}</p>
      <p>{t(m.footer_openSource)}</p>
      <p>{t(m.footer_enjoyingPixelflare)}</p>
    </div> -->
  </aside>
</footer>
