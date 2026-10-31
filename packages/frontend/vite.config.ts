import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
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
      // Deprecated, kept until $lib imports move to #lib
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
