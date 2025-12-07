import { createContentLoader } from 'vitepress';

export default createContentLoader('**/*.md', {
  transform(rawData) {
    return rawData
      .filter(page => {
        // Exclude index page and node_modules
        return !page.url.includes('node_modules') && page.url !== '/';
      })
      .map(page => {
        // Extract section from URL
        const urlParts = page.url.split('/').filter(Boolean);
        const section = urlParts[0]
          ? urlParts[0].charAt(0).toUpperCase() + urlParts[0].slice(1)
          : 'Other';

        return {
          title: page.frontmatter.title || 'Untitled',
          description: page.frontmatter.description || '',
          url: page.url,
          section,
        };
      })
      .sort((a, b) => {
        // Sort by section, then by title
        if (a.section !== b.section) {
          return a.section.localeCompare(b.section);
        }
        return a.title.localeCompare(b.title);
      });
  },
});
