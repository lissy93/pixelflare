import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { SvelteKitPWA } from '@vite-pwa/sveltekit';

const serviceWorkerConfig = {
  srcDir: './src',
  strategies: 'generateSW',
  scope: '/',
  base: '/',
  includeAssets: [
    'favicon.ico',
    'icons/*.png',
    'logo.png',
    'og-default.png',
    'og-twitter.png',
    'safari-pinned-tab.svg',
  ],
  manifest: false, // Because we already have menifest, in ./static/manifest.json
  injectRegister: 'auto',
  workbox: {
    globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
    // Runtime caching strategies
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'google-fonts-cache',
          expiration: {
            maxEntries: 10,
            maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
      {
        urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'gstatic-fonts-cache',
          expiration: {
            maxEntries: 10,
            maxAgeSeconds: 60 * 60 * 24 * 365,
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
      {
        // Cache images from CDN with size limits
        urlPattern: ({ url }) => {
          return (
            url.origin === self.location.origin &&
            (url.pathname.startsWith('/u/') || url.pathname.match(/\.(png|jpg|jpeg|svg|gif|webp)$/))
          );
        },
        handler: 'CacheFirst',
        options: {
          cacheName: 'images-cache',
          expiration: {
            maxEntries: 100,
            maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
      {
        // Network-first for API calls (never cache)
        urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
        handler: 'NetworkOnly',
      },
      {
        // Network-first for authenticated pages (never cache)
        urlPattern: ({ url }) => url.pathname.startsWith('/app/'),
        handler: 'NetworkOnly',
      },
      {
        // Stale-while-revalidate for public pages
        urlPattern: ({ url, request }) => {
          return (
            request.mode === 'navigate' &&
            !url.pathname.startsWith('/app/') &&
            !url.pathname.startsWith('/api/')
          );
        },
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages-cache',
          expiration: {
            maxEntries: 50,
            maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
          },
          networkTimeoutSeconds: 3,
        },
      },
    ],
    // Don't cache certain paths
    navigateFallbackDenylist: [/^\/api\//, /^\/app\//],
    // Clean up old caches
    cleanupOutdatedCaches: true,
  },
  registerType: 'autoUpdate',
  devOptions: {
    enabled: false,
    type: 'module',
  },
};

export default defineConfig({
  plugins: [
    tailwindcss(),
    // Kit 3 no longer reads svelte.config.js, all its config lives here now
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({
        routes: {
          include: ['/*'],
          exclude: ['<build>', '<files>', '<prerendered>'],
        },
      }),
      paths: {
        assets: '',
        relative: false,
      },
      // Deprecated in favour of #lib subpath imports, but moving 1k+ imports is its own job
      alias: {
        $lib: './src/lib',
        '$lib/*': './src/lib/*',
        $components: './src/lib/components',
        '$components/*': './src/lib/components/*',
        '$shared/*': '../shared/src/*',
      },
    }),
    SvelteKitPWA(serviceWorkerConfig),
  ],
  resolve: {
    alias: {
      $shared: '../shared/src',
    },
  },
});
