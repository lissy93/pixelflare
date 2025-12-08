<script setup lang="ts">
import { ref } from 'vue';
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
    let current = root;

    parts.forEach((part: string, index: number) => {
      if (!current.children.has(part)) {
        const isLeaf = index === parts.length - 1;
        current.children.set(part, {
          title: isLeaf ? page.title : part.charAt(0).toUpperCase() + part.slice(1),
          url: isLeaf ? page.url : undefined,
          description: isLeaf ? page.description : undefined,
          children: new Map(),
          isExpanded: true, // Expanded by default
        });
      }
      current = current.children.get(part)!;
    });
  });

  return root;
};

const tree = ref(buildTree());
</script>

<template>
  <div class="page-tree">
    <div v-for="[key, node] in tree.children" :key="key" class="tree-section">
      <div class="section-title" @click.prevent="node.isExpanded = !node.isExpanded">
        <span class="toggle" :class="{ rotated: node.isExpanded }">▶</span>
        {{ node.title }}
      </div>

      <Transition name="expand">
        <div v-show="node.isExpanded" class="section-content">
          <template v-for="[childKey, child] in node.children" :key="childKey">
            <!-- Leaf node (actual page) -->
            <div v-if="child.url" class="page-item">
              <a :href="child.url" class="page-link">
                {{ child.title }}
              </a>
              <p v-if="child.description" class="page-description">
                {{ child.description }}
              </p>
            </div>

            <!-- Branch node (folder with children) -->
            <div v-else class="subsection">
              <div class="subsection-title" @click.prevent="child.isExpanded = !child.isExpanded">
                <span class="toggle" :class="{ rotated: child.isExpanded }">▶</span>
                {{ child.title }}
              </div>

              <Transition name="expand">
                <div v-show="child.isExpanded" class="subsection-content">
                  <div
                    v-for="[grandchildKey, grandchild] in child.children"
                    :key="grandchildKey"
                    class="page-item"
                  >
                    <a :href="grandchild.url" class="page-link">
                      {{ grandchild.title }}
                    </a>
                    <p v-if="grandchild.description" class="page-description">
                      {{ grandchild.description }}
                    </p>
                  </div>
                </div>
              </Transition>
            </div>
          </template>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.page-tree {
  font-family: var(--vp-font-family-base);
  padding-bottom: 2rem;
}

.tree-section {
  margin-bottom: 2rem;
}

.tree-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 1.12rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  cursor: pointer;
  user-select: none;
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

.section-content {
  padding-left: 1.5rem;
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

.page-item {
  margin: 0.25rem 0;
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
}

.page-description::before {
  /* content: ' - ';
  color: var(--vp-c-text-3); */
}

.subsection {
  margin: 0.75rem 0;
  .page-link { min-width: 10.5rem; }
}

.subsection-title {
  font-weight: 600;
  color: var(--vp-c-text-1);
  cursor: pointer;
  user-select: none;
  padding: 0.25rem 0;
}

.subsection-title:hover {
  color: var(--vp-c-brand-1);
}

.subsection-content {
  padding-left: 1.5rem;
  margin-top: 0.5rem;
}

@media (max-width: 768px) {
  .page-tree {
    padding: 1.5rem;
  }

  .section-content,
  .subsection-content {
    padding-left: 1.5rem;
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
