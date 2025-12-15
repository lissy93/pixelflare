<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useData } from 'vitepress';

const { page } = useData();
const isOpen = ref(false);

const toggleToc = () => {
  isOpen.value = !isOpen.value;
};

const closeToc = () => {
  isOpen.value = false;
};

// Get headings from page
const headings = ref<{ level: number; text: string; link: string }[]>([]);

onMounted(() => {
  // Extract headings from the page
  const headers = Array.from(document.querySelectorAll('.vp-doc h2, .vp-doc h3, .vp-doc h4'));
  headings.value = headers.map((h) => ({
    level: parseInt(h.tagName[1]),
    text: h.textContent || '',
    link: `#${h.id}`,
  }));
});

const handleClick = (link: string) => {
  closeToc();
  // Smooth scroll to heading
  const element = document.querySelector(link);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' });
  }
};
</script>

<template>
  <div class="mobile-toc">
    <!-- Floating TOC Button -->
    <button
      v-if="headings.length > 0"
      class="toc-toggle"
      :class="{ active: isOpen }"
      @click="toggleToc"
      aria-label="Table of contents"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
      </svg>
    </button>

    <!-- TOC Overlay -->
    <Transition name="fade">
      <div v-if="isOpen" class="toc-overlay" @click="closeToc"></div>
    </Transition>

    <!-- TOC Panel -->
    <Transition name="slide">
      <aside v-if="isOpen" class="toc-panel">
        <div class="toc-header">
          <h3>On this page</h3>
          <button @click="closeToc" aria-label="Close" class="close-btn">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <nav class="toc-content">
          <ul>
            <li
              v-for="heading in headings"
              :key="heading.link"
              :class="`level-${heading.level}`"
            >
              <a :href="heading.link" @click.prevent="handleClick(heading.link)">
                {{ heading.text }}
              </a>
            </li>
          </ul>
        </nav>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.mobile-toc {
  display: none;
}

/* Show only on mobile/tablet */
@media (max-width: 1280px) {
  .mobile-toc {
    display: block;
  }
}

/* Floating TOC Button */
.toc-toggle {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  z-index: 99;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
  color: white;
  border: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.toc-toggle:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.toc-toggle.active {
  background: var(--vp-c-brand-2);
}

/* Overlay */
.toc-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 100;
}

/* TOC Panel */
.toc-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(80vw, 320px);
  background: var(--vp-c-bg);
  box-shadow: -4px 0 12px rgba(0, 0, 0, 0.1);
  z-index: 101;
  overflow-y: auto;
  padding: 1.5rem;
}

.toc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.toc-header h3 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  color: var(--vp-c-text-2);
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.close-btn:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-default-soft);
}

/* TOC Content */
.toc-content ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.toc-content li {
  margin: 0.5rem 0;
}

.toc-content a {
  display: block;
  color: var(--vp-c-text-2);
  text-decoration: none;
  font-size: 0.875rem;
  line-height: 1.5;
  transition: color 0.2s;
  padding: 0.25rem 0;
}

.toc-content a:hover {
  color: var(--vp-c-brand-1);
}

.toc-content .level-3 {
  padding-left: 1rem;
}

.toc-content .level-4 {
  padding-left: 2rem;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
