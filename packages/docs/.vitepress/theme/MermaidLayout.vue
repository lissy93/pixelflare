<script setup lang="ts">
import { useData } from 'vitepress';
import { onMounted, watch } from 'vue';
import DefaultTheme from 'vitepress/theme';
import Breadcrumbs from '../components/Breadcrumbs.vue';
import MobileToc from '../components/MobileToc.vue';

const { Layout } = DefaultTheme;
const { page, isDark, frontmatter } = useData();

const initMermaid = async () => {
  if (!page.value?.frontmatter?.mermaid) return;

  try {
    if (!window.mermaid) {
      const { default: mermaid } =
        await import('https://cdn.jsdelivr.net/npm/mermaid@11.12.2/+esm');
      window.mermaid = mermaid;
    }

    window.mermaid.initialize({
      startOnLoad: false,
      theme: isDark.value ? 'dark' : 'default',
    });

    const mermaidBlocks = document.querySelectorAll('.language-mermaid');
    if (mermaidBlocks.length === 0) return;

    mermaidBlocks.forEach((block, index) => {
      const codeElement = block.querySelector('code');
      if (!codeElement) return;

      const code = codeElement.textContent?.trim();
      if (!code) return;

      const id = `mermaid-${Date.now()}-${index}`;
      const container = document.createElement('div');
      container.className = 'mermaid-container';

      window.mermaid
        .render(id, code)
        .then(({ svg }) => {
          if (svg && block.parentNode) {
            container.innerHTML = svg;
            block.replaceWith(container);
          }
        })
        .catch((err) => {
          console.warn('Mermaid rendering failed:', err);
        });
    });
  } catch (err) {
    console.warn('Mermaid initialization failed:', err);
  }
};

onMounted(() => {
  initMermaid();
});

watch([() => page.value.relativePath, isDark], () => {
  setTimeout(initMermaid, 100);
});
</script>

<template>
  <Layout>
    <!-- Add breadcrumbs before content (unless disabled in frontmatter) -->
    <template #doc-before>
      <Breadcrumbs v-if="frontmatter.breadcrumbs !== false" />
    </template>

    <!-- Mobile table of contents -->
    <template #layout-bottom>
      <MobileToc />
    </template>
  </Layout>
</template>

<style>
.mermaid-container {
  display: flex;
  justify-content: center;
  margin: 1.5rem 0;
  overflow-x: auto;
}

.mermaid-container svg {
  max-width: 100%;
  height: auto;
}
</style>
