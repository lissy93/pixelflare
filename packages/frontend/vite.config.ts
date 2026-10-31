import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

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
  ],
  resolve: {
    alias: {
      $shared: '../shared/src',
    },
  },
});
