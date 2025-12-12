<script lang="ts">
  import type { DocManifest } from '@pixflare/shared';
  import docsManifestRaw from '@pixflare/shared/docs-manifest.json';
  import { HandMetal, Heart } from 'lucide-svelte';

  const docsManifest = docsManifestRaw as DocManifest;
  const featuredDocs = docsManifest.pages.filter((page) => page.featured).slice(0, 6);
</script>

<footer class="footer footer-center bg-base-200 text-base-content flex flex-col gap-0">
  <div class="w-full px-8 pt-6 pb-4">
    <div class="grid w-full grid-cols-2 gap-8 md:grid-cols-4">
      <nav class="flex flex-col gap-1 items-start">
        <h6 class="footer-title">Product</h6>
        <a href="/" class="link link-hover">Home</a>
        <a href="/about" class="link link-hover">About</a>
        <a href="/docs" class="link link-hover">Documentation</a>
      </nav>

      <nav class="flex flex-col gap-1 items-start">
        <h6 class="footer-title">Resources</h6>
        <a
          href="https://github.com/lissy93/pixelflare"
          class="link link-hover"
          target="_blank"
          rel="noopener noreferrer">GitHub</a
        >
        <a href="/docs/usage/api" class="link link-hover">API Reference</a>
        <a href="/docs/sitemap" class="link link-hover">Docs Sitemap</a>
      </nav>

      {#if featuredDocs.length > 0}
        <nav class="flex flex-col gap-1 items-start">
          <h6 class="footer-title">Documentation</h6>
          {#each featuredDocs as doc}
            <a href="/docs{doc.url}" class="link link-hover">{doc.title}</a>
          {/each}
        </nav>
      {/if}

      <nav class="flex flex-col gap-1 items-start">
        <h6 class="footer-title">Legal</h6>
        <a href="/docs/legal/license" class="link link-hover">License (MIT)</a>
        <a href="/docs/legal/privacy" class="link link-hover">Privacy</a>
        <a href="/docs/legal/terms" class="link link-hover">Terms</a>
      </nav>
    </div>
  </div>

  <aside class="w-full border-t border-base-300 mt-3 flex justify-between bg-base-300 p-4">
    <div class="flex flex-row justify-start gap-4">
      <img
        width="64"
        class="filter grayscale-[0.9] w-16"
        src="https://pixelflare.cc/alicia/pixelflare/logo-small-transparent/w128"
        alt="logo-small-transparent"
      />
      <div class="flex flex-col text-left opacity-50">
        <p>© 2025 Pixelflare. All rights reserved.</p>
        <p>Pixelflare and the Pixelflare logo are trademarks of Pixelflare</p>
        <p>Open source components are licensed under MIT, © Alicia Sykes 2025</p>
      </div>
    </div>
    <div
      class="py-1 px-2 bg-indigo-400/10 rounded-lg flex gap-4 items-center opacity-80 hover:opacity-100 transition-opacity duration-200 ease-in-out"
    >
      <a href="https://github.com/lissy93" target="_blank" rel="noopener noreferrer">
        <img
          src="https://github.com/lissy93.png"
          width="64"
          height="64"
          class="rounded-lg"
          alt="Lissy93 on GitHub"
        />
      </a>
      <div class="">
        <p>
          Built with 🩷 and 🍵 by <a
            href="https://github.com/lissy93"
            target="_blank"
            rel="noopener noreferrer"
            class="underline">Alicia Sykes</a
          >
        </p>
        <p>Made possible by my kind sponsors.</p>
        <div class="flex gap-2 mt-2">
          <a
            class="btn btn-xs text-black bg-pink-400 hover:bg-pink-500 transition-colors duration-200 ease-in-out"
            target="_blank"
            rel="noopener noreferrer"
            href="https://github.com/sponsors/lissy93"
          >
            <Heart class="w-3 h-3" />
            Sponsor
          </a>
          <a
            class="btn btn-xs text-black bg-cyan-400 hover:bg-cyan-500 transition-colors duration-200 ease-in-out"
            target="_blank"
            rel="noopener noreferrer"
            href="https://apps.aliciasykes.com"
          >
            <HandMetal class="w-3 h-3" />
            More Apps
          </a>
        </div>
      </div>
    </div>
    <!-- <div class="flex flex-col">
      <p>Pixelflare is developed and hosted by Alicia Sykes (@Lissy93).</p>
      <p>The code is free and open source, and was made possible by my kind sponsors.</p>
      <p>Enjoying Pixelflare? You might be interested in the other apps I have published.</p>
    </div> -->
  </aside>
</footer>
