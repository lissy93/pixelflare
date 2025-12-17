import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      routes: {
        include: ['/*'],
        // exclude: ['<all>']
        exclude: ['<build>', '<files>', '<prerendered>'],
      },
    }),
    paths: {
      assets: '',
      relative: false,
    },
    alias: {
      $lib: './src/lib',
      '$lib/*': './src/lib/*',
      $components: './src/lib/components',
      '$components/*': './src/lib/components/*',
      '$shared/*': '../shared/src/*',
    },
  },
};

export default config;
