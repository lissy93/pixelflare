<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, useSlots } from 'vue';
import { useData } from 'vitepress';

const props = withDefaults(
  defineProps<{
    style?: string;
    showBorder?: boolean;
    showLineNumbers?: boolean;
    showFileMeta?: boolean;
    showFullPath?: boolean;
    showCopy?: boolean;
    fetchFromJsDelivr?: boolean;
    type?: 'code' | 'markdown' | 'ipynb';
  }>(),
  {
    showBorder: true,
    showLineNumbers: true,
    showFileMeta: true,
    showFullPath: true,
    showCopy: true,
    fetchFromJsDelivr: false,
  }
);

const { isDark } = useData();
const slots = useSlots();
const embedContainer = ref<HTMLDivElement | null>(null);
const scriptElement = ref<HTMLScriptElement | null>(null);
const githubUrl = ref<string>('');
const isValidUrl = ref(true);
const uniqueId = `gh-embed-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

// Extract GitHub URL from slot content
const extractUrlFromSlot = (): string => {
  const defaultSlot = slots.default?.();
  if (!defaultSlot || !defaultSlot[0]) return '';

  const content = defaultSlot[0].children;
  if (typeof content === 'string') {
    return content.trim();
  }

  return '';
};

// Validate GitHub URL
const isGitHubUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname === 'github.com' && urlObj.pathname.includes('/blob/');
  } catch {
    return false;
  }
};

// Get theme based on dark mode
const getTheme = (): string => {
  if (props.style) return props.style;
  return isDark.value ? 'atom-one-dark' : 'atom-one-light';
};

// Build embed script URL
const buildEmbedUrl = (): string => {
  const baseUrl = 'https://github-embed.as93.net/embed-v2.js';
  const params = new URLSearchParams();

  params.set('target', githubUrl.value);
  params.set('style', getTheme());

  if (props.showBorder) params.set('showBorder', 'on');
  if (props.showLineNumbers) params.set('showLineNumbers', 'on');
  if (props.showFileMeta) params.set('showFileMeta', 'on');
  if (props.showFullPath) params.set('showFullPath', 'on');
  if (props.showCopy) params.set('showCopy', 'on');
  if (props.fetchFromJsDelivr) params.set('fetchFromJsDelivr', 'on');
  if (props.type) params.set('type', props.type);

  return `${baseUrl}?${params.toString()}`;
};

// Load the embed script
const loadEmbed = () => {
  // Remove existing script if present
  if (scriptElement.value) {
    scriptElement.value.remove();
    scriptElement.value = null;
  }

  // Clear container
  if (embedContainer.value) {
    embedContainer.value.innerHTML = '';
  }

  if (!isValidUrl.value || !githubUrl.value) return;

  // Create script element
  const script = document.createElement('script');
  script.src = buildEmbedUrl();
  script.async = true;
  script.setAttribute('data-gh-embed-id', uniqueId);

  // Append to container
  if (embedContainer.value) {
    embedContainer.value.appendChild(script);
    scriptElement.value = script;
  }
};

// Initialize
onMounted(() => {
  githubUrl.value = extractUrlFromSlot();
  isValidUrl.value = isGitHubUrl(githubUrl.value);

  if (isValidUrl.value) {
    loadEmbed();
  }
});

// Watch for dark mode changes
watch(isDark, () => {
  if (isValidUrl.value && !props.style) {
    // Only reload if we're using auto dark mode (no custom style prop)
    loadEmbed();
  }
});

// Cleanup on unmount
onBeforeUnmount(() => {
  if (scriptElement.value) {
    scriptElement.value.remove();
  }
});
</script>

<template>
  <div class="github-file-embed">
    <!-- Show embed container if valid -->
    <div v-if="isValidUrl" ref="embedContainer" class="embed-container"></div>

    <!-- Fallback: show URL as link if invalid -->
    <div v-else class="embed-fallback">
      <a :href="githubUrl" target="_blank" rel="noopener noreferrer" class="github-link">
        {{ githubUrl || 'Invalid GitHub URL' }}
      </a>
    </div>
  </div>
</template>

<style scoped>

:global(.emgithub-file) {
  width: fit-content;
}

.github-file-embed {
  margin: 1.5rem 0;
}

.embed-container {
  width: 100%;
  overflow-x: auto;
}

.embed-fallback {
  padding: 1rem;
  background: var(--vp-c-bg-soft);
  border-left: 4px solid var(--vp-c-warning-1);
  border-radius: 0.5rem;
}

.github-link {
  color: var(--vp-c-brand-1);
  text-decoration: none;
  word-break: break-all;
  font-family: var(--vp-font-family-mono);
  font-size: 0.9rem;
}

.github-link:hover {
  text-decoration: underline;
}

/* Ensure emgithub iframe/content styles properly */
.embed-container :deep(iframe) {
  width: 100%;
  border: none;
}

.embed-container :deep(.emgithub-container) {
  margin: 0;
}
</style>
