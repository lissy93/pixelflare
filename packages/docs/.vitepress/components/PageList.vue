<script setup lang="ts">
import { ref } from 'vue';
import { withBase } from 'vitepress';
import { data as pages } from '../data/pages.data';

interface TreeNode {
  title: string;
  url?: string;
  description?: string;
  children: Map<string, TreeNode>;
  isExpanded?: boolean;
}

// Build tree structure from pages
const buildTree = () => {
  const root: TreeNode = { title: 'root', children: new Map(), isExpanded: true };

  // Filter out pages we don't want to show
  const filteredPages = pages.filter((page: any) => {
    const pagesToHide = ['/sitemap', '/'];
    if (pagesToHide.includes(page.url)) return false;
    if (page.title === 'Untitled') return false;
    if (page.title === 'Site Map') return false;
    return true;
  });

  filteredPages.forEach((page: any) => {
    const parts = page.url.split('/').filter(Boolean);
    const isFolderIndex = page.url.endsWith('/');
    let current = root;

    parts.forEach((part: string, index: number) => {
      if (!current.children.has(part)) {
        const isLeaf = index === parts.length - 1 && !isFolderIndex;
        current.children.set(part, {
          title: isLeaf ? page.title : part.charAt(0).toUpperCase() + part.slice(1),
          url: isLeaf ? page.url : undefined,
          description: isLeaf ? page.description : undefined,
          children: new Map(),
          isExpanded: index === 0, // Only top-level sections start open
        });
      }
      current = current.children.get(part)!;
    });

    // Sub-sections take their name from their index page
    if (isFolderIndex && parts.length > 1) current.title = page.title;
  });

  // List each section's pages first, with sub-sections at the end
  root.children.forEach((section) => {
    section.children = new Map(
      [...section.children].sort(([, a], [, b]) => Number(!a.url) - Number(!b.url))
    );
  });

  return root;
};

const tree = ref(buildTree());
</script>

<template>
  <nav class="page-tree" aria-label="Documentation pages">
    <ul class="tree-list">
      <li v-for="[key, node] in tree.children" :key="key" class="tree-section">
        <button
          class="section-title"
          :aria-expanded="node.isExpanded"
          @click.prevent="node.isExpanded = !node.isExpanded"
        >
          <span class="toggle" :class="{ rotated: node.isExpanded }">▶</span>
          {{ node.title }}
        </button>

        <Transition name="expand">
          <ul v-show="node.isExpanded" class="section-content">
            <template v-for="[childKey, child] in node.children" :key="childKey">
              <!-- Leaf node (actual page) -->
              <li v-if="child.url" class="page-item">
                <a :href="withBase(child.url)" class="page-link">
                  {{ child.title }}
                </a>
                <p
                  v-if="child.description"
                  class="page-description"
                  :title="child.description || 'Mystery page'"
                >
                  {{ child.description }}
                </p>
              </li>

              <!-- Branch node (folder with children) -->
              <li v-else class="subsection">
                <button
                  class="subsection-title"
                  :aria-expanded="child.isExpanded"
                  @click.prevent="child.isExpanded = !child.isExpanded"
                >
                  <span class="toggle" :class="{ rotated: child.isExpanded }">▶</span>
                  {{ child.title }}
                </button>

                <Transition name="expand">
                  <ul v-show="child.isExpanded" class="subsection-content">
                    <li
                      v-for="[grandchildKey, grandchild] in child.children"
                      :key="grandchildKey"
                      class="page-item"
                    >
                      <a :href="withBase(grandchild.url)" class="page-link">
                        {{ grandchild.title }}
                      </a>
                      <p
                        v-if="grandchild.description"
                        class="page-description"
                        :title="grandchild.description || 'Mystery page'"
                      >
                        {{ grandchild.description }}
                      </p>
                    </li>
                  </ul>
                </Transition>
              </li>
            </template>
          </ul>
        </Transition>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.page-tree {
  font-family: var(--vp-font-family-base);
  padding-bottom: 2rem;
}

/* Reset list styles for containers */
.tree-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.section-content,
.subsection-content {
  list-style: revert-layer;
  padding: 0;
  padding-left: 1.5rem;
  margin: 0;
}

.subsection {
  list-style: none;
}

/* Show bullets for actual page links */
.page-item {
  list-style: revert-layer;
  margin-left: 1.25rem;
}

.tree-section {
  margin-bottom: 2rem;
}

.tree-section:last-child {
  margin-bottom: 0;
}

.section-title,
.subsection-title {
  background: none;
  border: none;
  padding: 0;
  text-align: left;
  width: 100%;
  cursor: pointer;
  user-select: none;
  font-family: inherit;
}

.section-title {
  font-size: 1.12rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  margin-bottom: 0.5rem;
}

.section-title:hover {
  color: var(--vp-c-brand-1);
}

.toggle {
  display: inline-block;
  width: 1rem;
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
  transition: transform 0.2s ease;
  transform-origin: center;
}

.toggle.rotated {
  transform: rotate(90deg);
}

/* Vue transition classes */
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 5000px;
}

.page-link {
  display: inline;
  color: var(--vp-c-text-1);
  text-decoration: none;
  font-weight: 500;
  min-width: 12rem;
  margin-right: 0.5rem;
  display: inline-block;
}

.page-link:hover {
  color: var(--vp-c-brand-1);
}

.page-description {
  display: inline;
  margin: 0;
  padding-left: 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
  max-width: 50vw;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.page-description::before {
  /* content: ' - ';
  color: var(--vp-c-text-3); */
}

.subsection {
  margin: 0.75rem 0;
}

.subsection .page-link {
  min-width: 10.5rem;
}

.subsection-title {
  font-weight: 600;
  color: var(--vp-c-text-1);
  padding: 0.25rem 0;
}

.subsection-title:hover {
  color: var(--vp-c-brand-1);
}

.subsection-content {
  margin-top: 0.5rem;
}

@media (max-width: 768px) {
  .page-tree {
    padding: 1.5rem;
  }

  .page-link {
    display: block;
  }

  .page-description {
    display: block;
    margin-top: 0.25rem;
  }

  .page-description::before {
    content: '';
  }
}
</style>
