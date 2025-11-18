import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  resolve: {
    alias: {
      $shared: '../shared/src',
    },
  },
  build: {
    rollupOptions: {
      onwarn(warning, defaultHandler) {
        // Suppress eval warnings from file-type dependency (used by image-js for client-side image processing)
        if (warning.code === 'EVAL') {
          return;
        }
        defaultHandler(warning);
      },
    },
    target: 'es2020',
  },
  css: {
    transformer: 'postcss',
  },
  optimizeDeps: {
    exclude: ['file-type'],
  },
});
