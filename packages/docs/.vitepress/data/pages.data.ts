import { createContentLoader } from 'vitepress';
import type { DocPage } from '@pixflare/shared';

export default createContentLoader('**/*.md', {
  transform(rawData) {
    return rawData
      .filter((page) => {
        // Exclude index page and node_modules
        return !page.url.includes('node_modules') && page.url !== '/';
      })
      .map((page) => {
        // Extract section and subsection from URL
        const urlParts = page.url.split('/').filter(Boolean);
        const section = urlParts[0]
          ? urlParts[0].charAt(0).toUpperCase() + urlParts[0].slice(1)
          : 'Other';
        const subsection = urlParts[1]
          ? urlParts[1].charAt(0).toUpperCase() + urlParts[1].slice(1)
          : undefined;

        return {
          title: page.frontmatter.title || 'Untitled',
          description: page.frontmatter.description || '',
          url: page.url,
          section,
          subsection,
          priority: page.frontmatter.priority || 50,
          featured: page.frontmatter.featured || false,
        } satisfies DocPage;
      })
      .sort((a, b) => {
        // Sort by priority (lower = higher priority), then section, then title
        if (a.priority !== b.priority) {
          return a.priority - b.priority;
        }
        if (a.section !== b.section) {
          return a.section.localeCompare(b.section);
        }
        return a.title.localeCompare(b.title);
      });
  },
});
