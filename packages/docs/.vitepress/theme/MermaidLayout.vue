<script setup lang="ts">
import { useData } from 'vitepress';
import { onMounted, watch } from 'vue';
import DefaultTheme from 'vitepress/theme';

const { Layout } = DefaultTheme;
const { page, isDark } = useData();

const initMermaid = async () => {
  if (!page.value.frontmatter.mermaid) return;

  if (!window.mermaid) {
    const { default: mermaid } = await import('https://cdn.jsdelivr.net/npm/mermaid@11.12.2/+esm');
    window.mermaid = mermaid;
  }

  window.mermaid.initialize({
    startOnLoad: false,
    theme: isDark.value ? 'dark' : 'default',
  });

  const mermaidBlocks = document.querySelectorAll('.language-mermaid');
  mermaidBlocks.forEach((block, index) => {
    const codeElement = block.querySelector('code');
    if (!codeElement) return;

    const code = codeElement.textContent?.trim() || '';
    const id = `mermaid-${index}`;
    const container = document.createElement('div');
    container.className = 'mermaid-container';

    window.mermaid.render(id, code).then(({ svg }) => {
      container.innerHTML = svg;
      block.replaceWith(container);
    });
  });
};

onMounted(() => {
  initMermaid();
});

watch([() => page.value.relativePath, isDark], () => {
  setTimeout(initMermaid, 100);
});
</script>

<template>
  <Layout />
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
